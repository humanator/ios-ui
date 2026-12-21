#!/bin/bash
# Dedicated iPhone 17, portrait, initially light, default contrast and text size.
set -euo pipefail
device="${1:?Pass a booted simulator UDID}"
out="${2:?Pass a new capture directory}"
base="${3:-http://127.0.0.1:4191/ios-ui}"
mkdir "$out"
out=$(cd "$out" && pwd)
cd "$(dirname "$0")"
xcrun simctl list devices booted | awk -v id="$device" '
  /^-- / { os=$0 }
  index($0,id) && /iPhone 17 \(/ && os ~ /iOS 27\./ {print os, $0; found=1}
  END {exit !found}' > "$out/settings.txt"
{
  echo "Commit $(git rev-parse HEAD)"
  git status --short --untracked-files=no
  xcodebuild -version
} >> "$out/settings.txt"
./run.sh "$device" --install-only
cd "$out"
driver=(agent-device --platform ios --udid "$device" --session "reference-$$")
if [[ -n "${AGENT_DEVICE:-}" ]]; then driver=("$AGENT_DEVICE"); fi
drive() { "${driver[@]}" "$@"; }
app=dev.ios-ui.reference
drive open "$app" --no-snapshot
echo "Light and dark, default contrast and zoom required, $base/forms/" >> settings.txt
cleanup() {
  drive settings appearance light || echo "Failed to restore light mode" >&2
  if [[ -z "${AGENT_DEVICE:-}" ]]; then drive close; fi
}
trap cleanup EXIT
drive settings text-size | tee -a settings.txt | grep -i 'is large$'

capture() {
  sleep 3
  drive snapshot > "$mode-$1.txt"
  grep -Fq "$2" "$mode-$1.txt"
  drive screenshot "$out/$mode-$1.png" --pixel-density 3
}

transition() {
  drive record start "$out/$mode-$1.mp4" --hide-touches
  sleep 1
  drive press 156 "$2" || { drive record stop; return 1; }
  sleep 1
  drive record stop
}

for mode in light dark; do
  drive settings appearance "$mode"
  drive open "$app" --relaunch --launch-args=-components --no-snapshot
  capture native-city 'Where to?'
  drive open "$app" --relaunch --launch-args=-navigation --launch-args=-forms-tab --no-snapshot
  capture native-tabs '"Forms" [selected]'
  transition native 822
  drive open "$base/forms/?capture=$mode-$(date +%s)" --no-snapshot
  capture safari '"City"'
  transition safari 724
done
