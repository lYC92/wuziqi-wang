#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tools="${WW_BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}"
jar="${WW_ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-35/android.jar}"
signing="${WW_SIGNING_DIR:?Set WW_SIGNING_DIR to a private directory outside the repository}"
signing="$(cd "$signing" && pwd -P)"
case "$signing/" in "$(pwd -P)/"*) echo "Use an external signing directory" >&2; exit 1;; esac
npm run build
mkdir -p build dist
tmp="$(mktemp -d "$PWD/build/apk-XXXXXX")"
mkdir -p "$tmp"/{classes,dex,assets,res/drawable-nodpi}
cp -R android/res/. "$tmp/res/"
cp assets/coach.webp "$tmp/res/drawable-nodpi/"
cp dist/index.html "$tmp/assets/"
"$tools/aapt2" compile --dir "$tmp/res" -o "$tmp/res.zip"
"$tools/aapt2" link -I "$jar" --manifest android/AndroidManifest.xml -A "$tmp/assets" \
  -o "$tmp/base.apk" "$tmp/res.zip"
javac -encoding UTF-8 --release 8 -classpath "$jar" -d "$tmp/classes" android/MainActivity.java
"$tools/d8" --lib "$jar" --min-api 26 --output "$tmp/dex" "$tmp"/classes/com/wuziqiwang/offline/*.class
(cd "$tmp/dex" && zip -q "$tmp/base.apk" classes.dex)
"$tools/zipalign" -f -p 4 "$tmp/base.apk" "$tmp/aligned.apk"
apk="dist/WuziqiWang-v1.0.0.apk"
"$tools/apksigner" sign --ks "$signing/wang.p12" --ks-key-alias wang --ks-pass "file:$signing/password" \
  --out "$apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose "$apk"
"$tools/zipalign" -c -p 4 "$apk"
"$tools/aapt" dump badging "$apk" | grep -E '^(package|sdkVersion|targetSdkVersion|application-label:|launchable-activity)'
if "$tools/aapt" dump permissions "$apk" | grep -q 'uses-permission'; then exit 1; fi
unzip -p "$apk" assets/index.html | cmp - dist/index.html
