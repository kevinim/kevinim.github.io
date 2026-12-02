#!/usr/bin/env bash
# Run a named CI suite with command tracing and, on failure, publish WHY it
# failed: the exact failing command, the first assertion/error lines and the
# log tail go to the job summary plus an ::error annotation on the check.
# Usage: bash scripts/ci-run-suite.sh "<suite name>" "<commands>"
# Never prints environment variables or secrets (xtrace shows commands only).
set -uo pipefail
suite="${1:?suite name required}"
commands="${2:?commands required}"
log="${RUNNER_TEMP:-/tmp}/ci-suite-${suite//[^A-Za-z0-9_-]/_}.log"
# PS4 marks every traced command so the last one before failure is findable.
# Set inside the child: bash ignores an inherited PS4 when running as root.
script="${log%.log}.sh"
{ printf '%s\n' 'PS4="+CMD: "' 'set -o errexit -o pipefail -o xtrace'; printf '%s\n' "$commands"; } > "$script"
bash "$script" 2>&1 | tee "$log"
rc=${PIPESTATUS[0]}
if [ "$rc" -ne 0 ]; then
  failed_cmd=$(grep -E '^\+CMD: ' "$log" | tail -n 1 | sed 's/^+CMD: //' | cut -c1-240)
  first=$(grep -m 5 -E 'not ok|AssertionError|ERR_ASSERTION|Error:|FAIL' "$log" | cut -c1-240)
  oneline=$(printf '%s' "${first%%$'\n'*}" | tr -d '\r' | cut -c1-180)
  echo "::error title=${suite} failed::${failed_cmd} :: ${oneline:-see log tail}"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    {
      echo "### ❌ ${suite} failed (exit ${rc})"
      echo
      echo "**Failing command:** \`${failed_cmd:-unknown}\`"
      echo
      echo "**First assertion / error lines:**"
      echo '```'
      echo "${first:-none matched}"
      echo '```'
      echo "<details><summary>Last 60 log lines</summary>"
      echo
      echo '```'
      tail -n 60 "$log" | grep -v '^+CMD: ' | cut -c1-300
      echo '```'
      echo "</details>"
    } >> "$GITHUB_STEP_SUMMARY"
  fi
elif [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "### ✅ ${suite} passed" >> "$GITHUB_STEP_SUMMARY"
fi
exit "$rc"
