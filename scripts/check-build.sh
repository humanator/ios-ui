#!/usr/bin/env bash
# Fails if the committed public/r is out of date with registry.json and registry/.
set -euo pipefail
cd "$(dirname "$0")/.."
npx shadcn build
if [ -n "$(git status --porcelain public/r)" ]; then
  git status --porcelain public/r >&2
  echo "FAIL: public/r is out of date. Run npm run build and commit the result." >&2
  exit 1
fi
echo "PASS: public/r matches the registry sources"
