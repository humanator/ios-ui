#!/bin/bash
# Run against a dedicated portrait iPhone 17 simulator at default Safari zoom.
set -euo pipefail
device="${1:?Pass a booted simulator UDID}"
out="${2:?Pass a directory for candidate screenshots}"
base="${3:-http://127.0.0.1:3000/ios-ui}"
mkdir -p "$out"
out=$(cd "$out" && pwd)
cd "$(dirname "$0")"
ui() { xcrun simctl ui "$device" "$@"; }
appearance=$(ui appearance)
size=$(ui content_size)
contrast=$(ui increase_contrast)
trap 'ui appearance "$appearance"; ui content_size "$size"; ui increase_contrast "$contrast"' EXIT
ui content_size "${TEXT_SIZE:-large}"
ui increase_contrast "${CONTRAST:-disabled}"
{
  xcrun simctl list devices booted | awk -v id="$device" '/^-- / { os=$0 } index($0,id) { print os, $0 }'
  echo "Commit $(git rev-parse HEAD)"
  echo "Text size $(ui content_size), increase contrast $(ui increase_contrast)"
  echo "Light and dark, empty City, closed disclosure, Forms selected, $base/forms/"
} > "$out/settings.txt"
./run.sh "$device" -components
capture() {
  sleep 5
  xcrun simctl io "$device" screenshot "$out/$mode-$1.png"
}
for mode in light dark; do
  ui appearance "$mode"
  xcrun simctl launch --terminate-running-process "$device" dev.ios-ui.reference -components
  capture native-city
  xcrun simctl launch --terminate-running-process "$device" dev.ios-ui.reference -navigation -forms-tab
  capture native-tabs
  xcrun simctl openurl "$device" "$base/forms/?capture=$mode-$(date +%s)"
  capture safari
done
