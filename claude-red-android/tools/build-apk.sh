#!/usr/bin/env bash
#
# One-shot debug APK build for claude-red Android.
#
# Requires outbound access to dl.google.com (Android SDK + Google Maven) and the
# usual Gradle/Maven hosts. Run from anywhere; paths are resolved relative to the
# project root (the parent of this tools/ directory).
#
# Usage:
#   tools/build-apk.sh                 # installs SDK into ./.android-sdk if absent
#   ANDROID_SDK_ROOT=/opt/android-sdk tools/build-apk.sh   # use an existing SDK
#
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

COMPILE_SDK=35
BUILD_TOOLS="35.0.0"
CLT_VERSION="11076708"   # command-line tools (stable); bump if needed
SDK_ROOT="${ANDROID_SDK_ROOT:-$PROJECT_ROOT/.android-sdk}"

echo "==> Project:  $PROJECT_ROOT"
echo "==> SDK root: $SDK_ROOT"

install_sdk() {
  mkdir -p "$SDK_ROOT/cmdline-tools"
  local tmp; tmp="$(mktemp -d)"
  local url="https://dl.google.com/android/repository/commandlinetools-linux-${CLT_VERSION}_latest.zip"
  echo "==> Downloading command-line tools: $url"
  curl -fsSL "$url" -o "$tmp/clt.zip"
  rm -rf "$SDK_ROOT/cmdline-tools/latest"
  unzip -q "$tmp/clt.zip" -d "$tmp"
  mv "$tmp/cmdline-tools" "$SDK_ROOT/cmdline-tools/latest"
  rm -rf "$tmp"
}

if [ ! -x "$SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" ]; then
  install_sdk
fi

export ANDROID_SDK_ROOT="$SDK_ROOT"
export ANDROID_HOME="$SDK_ROOT"
SDKMANAGER="$SDK_ROOT/cmdline-tools/latest/bin/sdkmanager"

echo "==> Accepting licenses"
yes | "$SDKMANAGER" --licenses >/dev/null || true

echo "==> Installing platform-tools, platforms;android-$COMPILE_SDK, build-tools;$BUILD_TOOLS"
"$SDKMANAGER" "platform-tools" "platforms;android-$COMPILE_SDK" "build-tools;$BUILD_TOOLS"

echo "sdk.dir=$SDK_ROOT" > local.properties
echo "==> Wrote local.properties"

echo "==> Building debug APK"
./gradlew --no-daemon :app:assembleDebug

APK="app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK" ]; then
  echo ""
  echo "==> BUILD OK: $PROJECT_ROOT/$APK"
  ls -lh "$APK"
else
  echo "!! APK not found at $APK" >&2
  exit 1
fi
