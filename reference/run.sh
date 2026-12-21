#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
device="${1:?Pass the UDID of a booted iOS 27 simulator}"
shift
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
target="$(uname -m)-apple-ios27.0-simulator"
if [[ "${1:-}" == "--colors" ]]; then
  xcrun --sdk iphonesimulator swiftc -target "$target" Colors.swift -o "$dir/Colors"
  xcrun simctl spawn "$device" "$dir/Colors"
  exit
fi
app="$dir/Reference.app"
mkdir "$app"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>dev.ios-ui.reference</string>
<key>CFBundleName</key><string>Reference</string>
<key>CFBundleExecutable</key><string>Reference</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>MinimumOSVersion</key><string>27.0</string>
<key>UILaunchScreen</key><dict/>
<key>UIApplicationSceneManifest</key><dict><key>UIApplicationSupportsMultipleScenes</key><false/></dict>
</dict></plist>
PLIST
xcrun --sdk iphonesimulator swiftc -parse-as-library -target "$target" Reference.swift -o "$app/Reference"
codesign -s - "$app"
xcrun simctl install "$device" "$app"
if [[ "${1:-}" == "--install-only" ]]; then exit 0; fi
xcrun simctl launch --terminate-running-process "$device" dev.ios-ui.reference "$@"
