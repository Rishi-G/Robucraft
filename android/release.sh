#!/bin/bash
# Makes a numbered release: KEYSTORE=... KEYPASS=... android/release.sh 0.4
# Saves apk/robucraft-0.4.apk, makes it the latest (apk/robucraft.apk), and updates apk/latest.json, which installed apps read to offer the update.
set -euo pipefail
V=${1:?version, such as 0.4}; [[ $V =~ ^([0-9]+)\.([0-9]+)$ ]]; cd "$(dirname "$0")/.."; CODE=$((BASH_REMATCH[1] * 1000 + BASH_REMATCH[2] + 100)); mkdir -p apk
[ ! -e "apk/robucraft-$V.apk" ] || { echo "$V already exists"; exit 1; }
NAME=$V CODE=$CODE android/build.sh "$PWD/apk/robucraft-$V.apk"; cp "apk/robucraft-$V.apk" apk/robucraft.apk
printf '{"version":"%s","code":%d,"mb":%d,"file":"robucraft-%s.apk"}\n' "$V" "$CODE" "$((($(stat -c %s apk/robucraft.apk) + 524288) / 1048576))" "$V" > apk/latest.json; cat apk/latest.json
