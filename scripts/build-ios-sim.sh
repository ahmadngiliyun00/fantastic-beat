#!/usr/bin/env bash
# Build aplikasi iOS untuk simulator, pasang, lalu jalankan.
# Pilih simulator dengan IOS_SIM_DEVICE (nama atau UDID), bawaan iPhone 17 Pro.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

APP_ID="id.my.ngiliyun.fantasticbeat"
DEVICE="${IOS_SIM_DEVICE:-iPhone 17 Pro}"
DERIVED="ios/DerivedData"

npm run build
npx cap sync ios

xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$DERIVED" -quiet build

APP="$DERIVED/Build/Products/Debug-iphonesimulator/App.app"

# simctl boot gagal bila simulator sudah menyala; itu bukan galat.
xcrun simctl boot "$DEVICE" 2>/dev/null || true
xcrun simctl bootstatus "$DEVICE" -b >/dev/null
if [[ -z "${IOS_SIM_HEADLESS:-}" ]]; then
  open -a Simulator
fi
xcrun simctl install "$DEVICE" "$APP"
xcrun simctl launch "$DEVICE" "$APP_ID"
echo "Berjalan di simulator: $DEVICE"
