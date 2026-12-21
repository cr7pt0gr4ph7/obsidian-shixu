#!/usr/bin/env bash
# Builds and tests the working tree the way the Build workflow does: npm ci, npm run build, npm test.
# Exits 0 when all three pass and 1 otherwise, so it can be used as the test of `git bisect run`.
# Used by .github/workflows/v2-staging.yml through v2-staging-bisect.sh and v2-staging-fix.sh.
#
# Environment:
#   CHECK_LOG_DIR   if set, the output is also written to $CHECK_LOG_DIR/<HEAD sha>.log (or $CHECK_LOG when set)
#   CHECK_LOG       file for the output, overriding CHECK_LOG_DIR
set -uo pipefail

log_file=${CHECK_LOG:-}
if [[ -z "$log_file" && -n "${CHECK_LOG_DIR:-}" ]]; then
  mkdir -p "$CHECK_LOG_DIR"
  log_file="$CHECK_LOG_DIR/$(git rev-parse HEAD).log"
fi
log_file=${log_file:-/dev/null}

run() {
  printf '\n$ %s\n' "$*"
  "$@"
}

{
  printf 'Checking %s\n' "$(git log -1 --format='%h %s' HEAD)"
  run npm ci --no-audit --no-fund && run npm run build && run npm test
} 2>&1 | tee "$log_file" >&2
status=${PIPESTATUS[0]}

if [[ $status -eq 0 ]]; then
  printf 'Check passed.\n' | tee -a "$log_file" >&2
  exit 0
fi
printf 'Check failed (exit %s).\n' "$status" | tee -a "$log_file" >&2
exit 1
