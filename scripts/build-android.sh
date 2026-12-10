#!/usr/bin/env bash
# Build APK Android lalu salin ke release/.
# Tanpa variabel keystore: APK debug (ditandatangani kunci debug SDK).
# Dengan FB_KEYSTORE_PATH, FB_KEYSTORE_PASSWORD, FB_KEY_ALIAS, FB_KEY_PASSWORD: APK rilis.
# Kata sandi hanya dibaca dari lingkungan (docs/08-PANDUAN-INSTAL-DAN-RILIS.md bagian 8.3).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Gradle di terminal harus memakai JDK 21 yang sama dengan Android Studio.
if [[ -z "${JAVA_HOME:-}" && -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]]; then
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
fi
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"

mode=debug
if [[ -n "${FB_KEYSTORE_PATH:-}" ]]; then
  for var in FB_KEYSTORE_PASSWORD FB_KEY_ALIAS FB_KEY_PASSWORD; do
    if [[ -z "${!var:-}" ]]; then
      echo "Variabel $var kosong. Isi keempat variabel keystore atau kosongkan semuanya untuk APK debug." >&2
      exit 1
    fi
  done
  if [[ ! -f "$FB_KEYSTORE_PATH" ]]; then
    echo "Keystore tidak ditemukan di $FB_KEYSTORE_PATH" >&2
    exit 1
  fi
  mode=release
fi

version="$(node -p "require('./package.json').version")"

# Vite tidak memeriksa tipe, jadi galat tipe harus menghentikan build di sini.
npm run typecheck
npm run build
npx cap sync android

if [[ "$mode" == release ]]; then
  (cd android && ./gradlew --no-daemon assembleRelease)
  apk="android/app/build/outputs/apk/release/app-release.apk"
  out="release/FantasticBeat-v${version}.apk"
else
  (cd android && ./gradlew --no-daemon assembleDebug)
  apk="android/app/build/outputs/apk/debug/app-debug.apk"
  out="release/FantasticBeat-v${version}-debug.apk"
fi

mkdir -p release
cp "$apk" "$out"
echo "APK $mode: $out"
