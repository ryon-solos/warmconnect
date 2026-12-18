#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$SDK" ]]; then
  echo "Set ANDROID_HOME to an Android SDK with platforms;android-34 and build-tools;34.0.0" >&2
  exit 1
fi
JAVA_HOME="${JAVA_HOME:-$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")}"
BT_VERSION="${BUILD_TOOLS_VERSION:-}"
if [[ -z "$BT_VERSION" ]]; then
  if [[ -d "$SDK/build-tools/34.0.0" ]]; then
    BT_VERSION="34.0.0"
  else
    BT_VERSION="$(ls "$SDK/build-tools" | sort -V | tail -n 1)"
  fi
fi
PLATFORM_VERSION="${PLATFORM_VERSION:-}"
if [[ -z "$PLATFORM_VERSION" ]]; then
  if [[ -d "$SDK/platforms/android-34" ]]; then
    PLATFORM_VERSION="android-34"
  else
    PLATFORM_VERSION="$(ls "$SDK/platforms" | sort -V | tail -n 1)"
  fi
fi
BT="$SDK/build-tools/$BT_VERSION"
PLATFORM="$SDK/platforms/$PLATFORM_VERSION/android.jar"
OUT="$ROOT/android/build"
SRC="$ROOT/android/app/src/main"

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

"$BT/aapt2" compile --dir "$SRC/res" -o "$OUT/res.zip"
"$BT/aapt2" link \
  -o "$OUT/base-unsigned.apk" \
  -I "$PLATFORM" \
  --manifest "$SRC/AndroidManifest.xml" \
  -R "$OUT/res.zip" \
  -A "$SRC/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code 3 \
  --version-name 1.2.0 \
  --auto-add-overlay

find "$OUT/gen" "$SRC/java" -name '*.java' > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" --release 8 -classpath "$PLATFORM" -d "$OUT/classes" @"$OUT/sources.txt"
find "$OUT/classes" -name '*.class' > "$OUT/classes.txt"
"$BT/d8" --lib "$PLATFORM" --output "$OUT/dex" --min-api 24 @"$OUT/classes.txt"
(cd "$OUT/dex" && zip -q -j "$OUT/base-unsigned.apk" classes.dex)

"$BT/zipalign" -f 4 "$OUT/base-unsigned.apk" "$OUT/aligned.apk"

KEYSTORE="$ROOT/android/field-demo.keystore"
if [[ ! -f "$KEYSTORE" ]]; then
  "$JAVA_HOME/bin/keytool" -genkeypair -v \
    -keystore "$KEYSTORE" \
    -alias warmconnect-field \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass warmconnect -keypass warmconnect \
    -dname "CN=WarmConnect Field Demo, OU=Community, O=WarmConnect, L=Portland, ST=OR, C=US"
fi

"$BT/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:warmconnect \
  --key-pass pass:warmconnect \
  --ks-key-alias warmconnect-field \
  --out "$OUT/WarmConnectField.apk" \
  "$OUT/aligned.apk"

"$BT/apksigner" verify --verbose "$OUT/WarmConnectField.apk"
"$BT/aapt" dump badging "$OUT/WarmConnectField.apk" | head -8

mkdir -p "$ROOT/public/downloads"
cp "$OUT/WarmConnectField.apk" "$ROOT/public/downloads/WarmConnectField.apk"
echo "Built $ROOT/public/downloads/WarmConnectField.apk"
