#!/usr/bin/env bash
# Сборка APK без Gradle: aapt + javac + dx + zipalign + apksigner.
# Ubuntu: sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(pwd)
ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
OUT=$ROOT/build
DIST=$ROOT/dist
APK_NAME=AltynQamal.apk
KS=${KEYSTORE:-$ROOT/keystore/release.jks}
KS_PASS=${KEYSTORE_PASS:-altynqamal}

rm -rf "$OUT" && mkdir -p "$OUT/assets/www" "$OUT/classes" "$OUT/gen" "$DIST"
cp www/*.html www/*.js www/*.png "$OUT/assets/www/"

# 1) ресурсы и манифест
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$OUT/assets" \
  -I "$ANDROID_JAR" -J "$OUT/gen" -F "$OUT/unsigned.apk"

# 2) Java → class → dex
if ! javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
  -d "$OUT/classes" $(find "$OUT/gen" android/src -name '*.java') 2> "$OUT/javac.log"; then
  grep -v '^Picked up' "$OUT/javac.log"; echo "javac failed"; exit 1
fi
test -f "$OUT/classes/kz/altynqamal/game/MainActivity.class"
dalvik-exchange --dex --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)

# 3) выравнивание и подпись
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
if [ ! -f "$KS" ]; then
  mkdir -p "$(dirname "$KS")"
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias altynqamal \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Altyn Qamal, O=Altyn Qamal, C=KZ" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --ks-key-alias altynqamal \
  --out "$DIST/$APK_NAME" "$OUT/aligned.apk"
apksigner verify --print-certs "$DIST/$APK_NAME" | head -3
ls -la "$DIST/$APK_NAME"
