#!/bin/bash
# Compare gesture outcomes, then record native motion from the compositor.
set -euo pipefail
cd "$(dirname "$0")/../.."
out=${1:-$(mktemp -d "${TMPDIR:-/tmp}/ios-ui-macos.XXXXXX")}
mkdir -p "$out/motion"
if [[ -n "$(find "$out" -type f)" ]]; then
  echo "Choose an empty output directory to avoid mixing capture runs" >&2
  exit 2
fi
echo "Writing macOS interactions to $out"
build=$(mktemp -d "${TMPDIR:-/tmp}/ios-ui-build.XXXXXX")
trap 'rm -r "$build"' EXIT
cp reference/macos/Controls.swift "$build/main.swift"
pids=()
finish() { for pid in "${pids[@]}"; do wait "$pid"; done; pids=(); }
npm run demo:build & pids+=($!)
swiftc -D ACTIVE -D INTERACTIONS "$build/main.swift" reference/macos/Gestures.swift -o "$build/gestures" & pids+=($!)
swiftc -D ACTIVE -D MOTION "$build/main.swift" reference/macos/{Gestures,Motion}.swift -o "$build/motion" & pids+=($!)
finish

# Run one native probe at a time. Two dismiss each other's pop-up menus.
node reference/macos/gestures.mjs "$out" & pids+=($!)
for mode in light dark; do
  "$build/gestures" "$out" $mode > "$out/$mode-native.log"
done
finish
python3 -B reference/macos/gestures.py "$out"

# ScreenCaptureKit can stall when two streams start together.
for mode in light dark; do
  "$build/motion" "$out/motion" $mode > "$out/motion/$mode.log" & pids+=($!)
  sleep 3
done
finish
grep -c frames "$out"/motion/*.log
