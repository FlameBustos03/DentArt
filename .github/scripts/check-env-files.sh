#!/usr/bin/env bash
set -euo pipefail

status=0
while IFS= read -r -d '' file; do
  base="${file##*/}"
  case "$base" in
    .env.example) ;;
    .env*)
      echo "Environment file must not be tracked: $file" >&2
      status=1
      ;;
  esac
done < <(git ls-files -z)

exit "$status"
