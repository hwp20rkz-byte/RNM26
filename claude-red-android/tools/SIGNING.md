# Release signing

The release variant is signed only when a `keystore.properties` file exists at the
project root (`claude-red-android/`). Without it, `:app:assembleRelease` still builds,
but produces an unsigned APK. `keystore.properties` and any `*.keystore` / `*.jks`
are git-ignored and must never be committed — they contain the private signing key.

## Generate a keystore

```bash
keytool -genkeypair -v \
  -keystore release.keystore \
  -alias claude-red \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=claude-red, O=SnailSploit, C=US"
```

Keep the resulting `release.keystore` **and** its password somewhere safe and backed
up. If you lose either, you can never ship an update to the same app package — Android
requires every update to be signed with the same key.

## keystore.properties

Create `claude-red-android/keystore.properties`:

```properties
storeFile=release.keystore
storePassword=YOUR_STORE_PASSWORD
keyAlias=claude-red
keyPassword=YOUR_KEY_PASSWORD
```

`storeFile` is resolved relative to the project root.

## Build

```bash
./gradlew :app:assembleRelease
# -> app/build/outputs/apk/release/app-release.apk
```

Verify the signature:

```bash
$ANDROID_HOME/build-tools/<ver>/apksigner verify --print-certs app-release.apk
```
