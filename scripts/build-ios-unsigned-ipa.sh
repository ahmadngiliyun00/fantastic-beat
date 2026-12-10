#!/usr/bin/env bash
# Build iOS untuk perangkat tanpa tanda tangan lalu kemas menjadi IPA di release/.
# IPA ini ditandatangani ulang oleh Sideloadly atau AltStore saat dipasang
# (docs/08-PANDUAN-INSTAL-DAN-RILIS.md bagian 5 dan 7.6).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DERIVED="ios/DerivedData-device"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

version="$(node -p "require('./package.json').version")"
out="release/FantasticBeat-v${version}-unsigned.ipa"

npm run build
npx cap sync ios

xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' \
  -derivedDataPath "$DERIVED" -quiet CODE_SIGNING_ALLOWED=NO build

mkdir -p "$STAGE/Payload" release
cp -R "$DERIVED/Build/Products/Release-iphoneos/App.app" "$STAGE/Payload/"
rm -f "$out"
(cd "$STAGE" && zip -qry "$ROOT/$out" Payload)

# codesign keluar dengan kode 1 untuk aplikasi tanpa tanda tangan, jadi keluarannya ditangkap dulu
# agar pipefail tidak menganggap pemeriksaan gagal.
info="$(codesign -dv "$STAGE/Payload/App.app" 2>&1 || true)"
if [[ "$info" == *"not signed at all"* ]]; then
  echo "IPA tanpa tanda tangan: $out"
else
  echo "Peringatan: App.app ternyata bertanda tangan." >&2
fi
