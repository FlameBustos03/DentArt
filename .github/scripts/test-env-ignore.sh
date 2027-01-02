#!/usr/bin/env bash
set -euo pipefail

for file in .env .env.production .env.development .env.local .env.production.local src/.env src/.env.production; do
  if ! git -c core.excludesFile=/dev/null check-ignore --no-index -q -- "$file"; then
    echo "Expected environment file to be ignored: $file" >&2
    exit 1
  fi
done

if git ls-files --error-unmatch .env.example >/dev/null 2>&1; then
  if git -c core.excludesFile=/dev/null check-ignore --no-index -q -- .env.example; then
    echo "Expected .env.example to remain trackable" >&2
    exit 1
  fi
fi

echo "Environment file ignore rules passed."
