#!/bin/bash
# Builds Robucraft.apk: the whole game packed into a small full-screen Android app.
# Ubuntu: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless zip
# Usage: KEYSTORE=/path/key.p12 KEYPASS=... android/build.sh out.apk   (keep the key private; updates need the same one)
set -euo pipefail
cd "$(dirname "$0")"; G=$(cd .. && pwd); OUT=$(realpath -m "${1:-Robucraft.apk}"); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; CODE=${CODE:-1}; NAME=${NAME:-1.0}
mkdir -p "$T/a/www" "$T/c" "$T/d"
cp -r "$G"/{index.html,style.css,src,vendor,assets,LICENSE} "$T/a/www/"; rm -f "$T"/a/www/assets/shot-*; cp app.js "$T/a/www/app.js"
sed -i 's|<script type="importmap">|<script src="app.js"></script>\n&|' "$T/a/www/index.html"; grep -q 'src="app.js"' "$T/a/www/index.html"
aapt2 compile --dir res -o "$T/res.zip"
aapt2 link -o "$T/u.apk" -I "$JAR" --manifest AndroidManifest.xml -A "$T/a" --min-sdk-version 24 --target-sdk-version 34 --version-code "$CODE" --version-name "$NAME" "$T/res.zip"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$T/c" $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$T/d/classes.dex" "$T/c"
(cd "$T/d" && zip -q ../u.apk classes.dex); zipalign -f 4 "$T/u.apk" "$T/al.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --min-sdk-version 24 --out "$OUT" "$T/al.apk"; rm -f "$OUT.idsig"
echo "$OUT"
