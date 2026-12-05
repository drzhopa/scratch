#!/bin/sh
set -eu

icons="$(cd "$(dirname "$0")/../src-tauri/icons" && pwd)"
output="$(mktemp -d)"
trap 'rm -rf "$output"' EXIT

xcrun actool "$icons/AppIcon.icon" \
  --compile "$output" \
  --output-partial-info-plist "$output/Info.plist" \
  --app-icon AppIcon \
  --development-region en \
  --target-device mac \
  --minimum-deployment-target 26.0 \
  --platform macosx \
  --warnings --notices

sips -s format png -Z 512 "$output/AppIcon.icns" --out "$output/icon.png"
cp "$output/Assets.car" "$icons/Assets.car"
cp "$output/AppIcon.icns" "$icons/icon.icns"
cp "$output/icon.png" "$icons/icon.png"
sips -z 32 32 "$icons/icon.png" --out "$icons/32x32.png"
sips -z 128 128 "$icons/icon.png" --out "$icons/128x128.png"
sips -z 256 256 "$icons/icon.png" --out "$icons/128x128@2x.png"
