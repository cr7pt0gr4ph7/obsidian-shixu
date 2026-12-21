#!/usr/bin/env bash
# Finds the merge commit of the staging branch that breaks the build. The staging branch is the base branch with
# one merge commit per pull request on top, so `git bisect --first-parent` between the base and the failing
# staging commit names the first merge after which `v2-staging-check.sh` fails. The merge's first parent (the
# staging branch just before it) is then checked again, and the pull request is also merged alone onto the base
# and checked, to tell a bad merge from a pull request that fails on its own.
# Used by the bisect job of .github/workflows/v2-staging.yml.
#
# Environment:
#   STAGING_SHA     the failing staging commit
#   BASE_SHA        the base branch commit it was built on
#   CHECK           path of v2-staging-check.sh (default: next to this script)
#   CHECK_LOG_DIR   directory for the logs of each check (default: $RUNNER_TEMP/v2-staging-logs)
#
# Writes to $GITHUB_OUTPUT: culprit, pr, pr_head, parent, parent_ok (true/false), pr_alone (ok/fail/conflict),
# base_ok (true/false), log (the culprit's check log).
set -euo pipefail

STAGING_SHA=${STAGING_SHA:?}
BASE_SHA=${BASE_SHA:?}
CHECK=${CHECK:-$(dirname "$0")/v2-staging-check.sh}
export CHECK_LOG_DIR=${CHECK_LOG_DIR:-${RUNNER_TEMP:-/tmp}/v2-staging-logs}
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/stderr}
OUT=${GITHUB_OUTPUT:-/dev/null}

log() { printf '%s\n' "$*" >&2; }
summary() { printf '%s\n' "$*" >>"$SUMMARY"; }
output() { printf '%s=%s\n' "$1" "$2" >>"$OUT"; }
check_at() { git checkout --quiet --force --detach "$1" && bash "$CHECK"; }
tail_log() { summary '```'; tail -n 40 "$1" | sed 's/\x1b\[[0-9;]*m//g' >>"$SUMMARY"; summary '```'; }

git fetch --quiet origin "$STAGING_SHA" "$BASE_SHA" 2>/dev/null || true
git config user.name >/dev/null || git config user.name 'github-actions[bot]'
git config user.email >/dev/null || git config user.email '41898282+github-actions[bot]@users.noreply.github.com'

summary "## Bisecting the failing build of \`${STAGING_SHA:0:8}\`"
summary ""

# The base itself must pass, otherwise there is no good end to bisect from.
if ! check_at "$BASE_SHA"; then
  output base_ok false
  summary "The base \`${BASE_SHA:0:8}\` fails on its own, so no merge is to blame:"
  tail_log "$CHECK_LOG_DIR/$BASE_SHA.log"
  exit 0
fi
output base_ok true

git bisect start --first-parent "$STAGING_SHA" "$BASE_SHA" >&2
git bisect run bash "$CHECK" >&2 || true
culprit=$(git rev-parse --verify --quiet refs/bisect/bad || true)
git bisect log >"$CHECK_LOG_DIR/bisect.log" || true
git bisect reset --quiet "$BASE_SHA" >&2 || true

if [[ -z "$culprit" || "$culprit" == "$BASE_SHA" ]]; then
  summary "Bisecting found no failing merge."
  exit 0
fi

subject=$(git log -1 --format=%s "$culprit")
pr=$(sed -nE 's/^Merge #([0-9]+):.*/\1/p' <<<"$subject")
parent=$(git rev-parse "$culprit^1")
pr_head=$(git rev-parse --verify --quiet "$culprit^2" || true)
output culprit "$culprit"
output pr "$pr"
output pr_head "$pr_head"
output parent "$parent"
output log "$CHECK_LOG_DIR/$culprit.log"

# git bisect does not check the commit it was given as bad, so the log of the staging tip may be missing.
if [[ ! -f "$CHECK_LOG_DIR/$culprit.log" ]]; then
  check_at "$culprit" || true
fi

summary "First failing merge: \`${culprit:0:8}\` $subject"
tail_log "$CHECK_LOG_DIR/$culprit.log"

# Check the merge's first parent again: the bisection assumed it passes unless it is the base.
if [[ "$parent" == "$BASE_SHA" ]] || check_at "$parent"; then
  output parent_ok true
  summary "- The commit before it, \`${parent:0:8}\`, passes."
else
  output parent_ok false
  summary "- **The commit before it, \`${parent:0:8}\`, fails too**: the failure is not caused by this merge alone."
fi

# Merge the pull request alone onto the base: if that fails too, the pull request is broken on its own.
pr_alone=conflict
if [[ -n "$pr_head" ]]; then
  git checkout --quiet --force --detach "$BASE_SHA"
  if git -c rerere.enabled=false merge --quiet --no-ff --no-edit "$pr_head" >&2; then
    if bash "$CHECK"; then pr_alone=ok; else pr_alone=fail; fi
  else
    git merge --abort || true
  fi
fi
output pr_alone "$pr_alone"
case $pr_alone in
  ok) summary "- #$pr merged alone onto the base passes, so the merge into the staging branch went wrong." ;;
  fail) summary "- **#$pr merged alone onto the base fails too**: the pull request itself needs fixing." ;;
  conflict) summary "- #$pr does not merge cleanly onto the base alone, so it was not checked on its own." ;;
esac
git checkout --quiet --force --detach "$BASE_SHA"
