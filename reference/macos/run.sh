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
# The main report draws the native window as active, beside a focused browser.
# The second leaves both windows inactive.
mkdir "$out/inactive"
swiftc -D ACTIVE reference/macos/Controls.swift -o "$out/Controls" &
swiftc reference/macos/Controls.swift -o "$out/inactive/Controls" &
wait
capture() {
  local folder=$1
  shift
  "$folder/Controls" "$folder" | tee "$folder/windows.txt"
  rm "$folder/Controls"
  node reference/macos/web.mjs "$folder" "$@"
  python3 reference/macos/compare.py "$folder"
}
capture "$out"
if capture "$out/inactive" --inactive && ! grep -q 'native .* false false$' "$out/inactive/windows.txt"; then
  echo "The native window was active, so ignore the inactive report" >&2
fi
