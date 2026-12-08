#!/usr/bin/env bash
# Retry Maven distribution transport only; never retry a failed build or test.
set -euo pipefail
bootstrap_log="$(mktemp)"
trap 'rm -f -- "$bootstrap_log"' EXIT
for attempt in 1 2 3; do
  if ./mvnw -B --version >"$bootstrap_log" 2>&1; then
    cat "$bootstrap_log"
    exit 0
  fi
  cat "$bootstrap_log"
  if ! grep -Eq '(wget|curl): Failed to fetch ' "$bootstrap_log"; then
    exit 1
  fi
  if [[ "$attempt" -eq 3 ]]; then
    exit 1
  fi
  echo "::warning::Maven distribution download failed; retrying bootstrap only (attempt $attempt/3)."
  sleep "$attempt"
done
