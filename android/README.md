# WarmConnect Field — Android companion wrapper

A tiny WebView wrapper around `https://ryon-solos.github.io/warmconnect/companion`.
The app is a focused field kit for head organizers: campaign alerts, campaign-scoped volunteer
applications, private pool balances, and the Android APK download link. Full dashboards
(donor, organizer, advertiser, admin) stay on the web app.

Because the wrapper loads the deployed `/companion` page, web-only companion updates appear without
rebuilding the APK. Rebuild when native wrapper code, permissions, metadata, or offline copy change.

## What the bridge provides

The companion page calls `window.AndroidField`:

- `notify(title, body)` — posts a native Android notification that opens the companion.

External links open in the device browser; anything not on `ryon-solos.github.io` is handed off
with an Android `VIEW` intent.

## Build

The APK is built without Gradle, using only the Android command-line tools.

Requires JDK 17+ and Android SDK Platform 34+ with matching Build-Tools (`ANDROID_HOME` or
`ANDROID_SDK_ROOT`). By default the script uses Build-Tools 34.0.0 / Platform `android-34` when
present, otherwise it selects the newest installed versions. Override with `BUILD_TOOLS_VERSION`
and `PLATFORM_VERSION` if needed.

```bash
JAVA_HOME=/path/to/jdk17 ANDROID_HOME=/path/to/android-sdk ./android/scripts/build.sh
```

The signed demo APK is written to `public/downloads/WarmConnectField.apk` so GitHub Pages serves
it at `/warmconnect/downloads/WarmConnectField.apk`.

> The signing key in `android/field-demo.keystore` is a public demo key (password
> `warmconnect`). Never use it for a production release.
