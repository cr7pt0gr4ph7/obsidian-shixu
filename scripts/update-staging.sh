#!/usr/bin/env bash
# Rebuild the staging branch: start from the base branch, merge every open,
# non-draft pull request, reuse recorded conflict resolutions (rerere) and
# resolve any remaining conflict automatically in favour of the pull request.
#
# Env: BASE_BRANCH (default v2), STAGING_BRANCH (default <base>-staging),
#      GH_REPO (owner/name, for `gh`), PUSH (default 1; 0 = keep local only).
set -euo pipefail

BASE_BRANCH=${BASE_BRANCH:-v2}
STAGING_BRANCH=${STAGING_BRANCH:-${BASE_BRANCH}-staging}
PUSH=${PUSH:-1}
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/null}

git config user.name  "${GIT_AUTHOR_NAME:-github-actions[bot]}"
git config user.email "${GIT_AUTHOR_EMAIL:-41898282+github-actions[bot]@users.noreply.github.com}"
git config rerere.enabled true
git config rerere.autoupdate true
git config merge.conflictStyle merge

git fetch --quiet origin "+refs/heads/${BASE_BRANCH}:refs/remotes/origin/${BASE_BRANCH}"
git checkout --quiet -B "$STAGING_BRANCH" "origin/${BASE_BRANCH}"

# Resolve every unmerged path in favour of the pull request ("theirs").
# Content conflicts only take the pull request's side of the conflicting hunks.
resolve_theirs() {
  local file tmp
  tmp=$(mktemp -d)
  while IFS= read -r file; do
    [ -n "$file" ] || continue
    if git cat-file -e ":3:$file" 2>/dev/null; then
      if git cat-file -e ":2:$file" 2>/dev/null; then
        git show ":2:$file" >"$tmp/ours"
        git show ":3:$file" >"$tmp/theirs"
        if git cat-file -e ":1:$file" 2>/dev/null; then
          git show ":1:$file" >"$tmp/base"
        else
          : >"$tmp/base"
        fi
        git merge-file -p --theirs "$tmp/ours" "$tmp/base" "$tmp/theirs" >"$tmp/out" || true
        cp "$tmp/out" "$file"
        git add -- "$file"
      else
        git checkout --theirs -- "$file" && git add -- "$file"   # deleted on our side
      fi
    else
      git rm --quiet --cached -- "$file" 2>/dev/null || true       # deleted by the PR
      rm -f -- "$file"
    fi
  done < <(git diff --name-only --diff-filter=U)
  rm -rf "$tmp"
}

{
  echo "## ${STAGING_BRANCH}"
  echo
  echo "Base: \`${BASE_BRANCH}\` @ $(git rev-parse --short HEAD)"
  echo
} >>"$SUMMARY"

mapfile -t prs < <(gh pr list --state open --draft=false --limit 200 \
  --json number,headRefOid --jq 'sort_by(.number) | .[] | "\(.number) \(.headRefOid)"')

merged=() skipped=()
for entry in "${prs[@]}"; do
  n=${entry%% *}
  if ! git fetch --quiet origin "+refs/pull/${n}/head:refs/remotes/pull/${n}"; then
    skipped+=("#${n} (fetch failed)"); continue
  fi
  if git merge-base --is-ancestor "refs/remotes/pull/${n}" HEAD; then
    merged+=("#${n} (already included)"); continue
  fi
  msg="Merge pull request #${n} into ${STAGING_BRANCH}"
  if git merge --no-ff --no-edit -m "$msg" "refs/remotes/pull/${n}" >/dev/null 2>&1; then
    merged+=("#${n}"); continue
  fi
  if [ -n "$(git diff --name-only --diff-filter=U)" ]; then
    resolve_theirs
    git rerere >/dev/null 2>&1 || true   # record the resolution for reuse
  fi
  if [ -z "$(git diff --name-only --diff-filter=U)" ] && git commit --no-edit -m "$msg (conflicts resolved automatically)" >/dev/null 2>&1; then
    merged+=("#${n} (conflicts resolved)")
  else
    git merge --abort 2>/dev/null || git reset --hard --quiet HEAD
    skipped+=("#${n} (could not be merged)")
  fi
done

{
  echo "Merged: ${merged[*]:-none}"
  echo
  echo "Skipped: ${skipped[*]:-none}"
} | tee -a "$SUMMARY"

if [ "$PUSH" = 1 ]; then
  git push --force origin "HEAD:refs/heads/${STAGING_BRANCH}"
fi
