#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
out=${1:-$(mktemp -d "${TMPDIR:-/tmp}/ios-ui-macos.XXXXXX")}
mkdir -p "$out"
if [[ -n "$(ls -A "$out")" ]]; then
  echo "Choose an empty output directory to avoid mixing capture runs" >&2
  exit 2
fi
echo "Writing macOS comparisons to $out"
sw_vers > "$out/system.txt"
xcodebuild -version >> "$out/system.txt"
git rev-parse HEAD >> "$out/system.txt"
git status --short >> "$out/system.txt"
npm run demo:build
swiftc reference/macos/Controls.swift -o "$out/Controls"
"$out/Controls" "$out" | tee "$out/windows.txt"
rm "$out/Controls"
node reference/macos/web.mjs "$out"
python3 reference/macos/compare.py "$out"
