# WarmConnect Field — Android companion wrapper

A tiny WebView wrapper around `https://ryon-solos.github.io/warmconnect/companion`.
The APK shows only notifications and approvals (no dashboards or navigation), and exposes a
JavaScript bridge so the web companion can trigger native Android notifications and UPI
payment intents.

## What the bridge provides

The companion page calls `window.AndroidField`:

- `notify(title, body)` — posts a native Android notification that opens the companion.
- `openUpi(uri)` — launches the device's UPI app with the `upi://pay?...` intent.

If no UPI app is installed, the app shows a short toast instead of crashing. In a normal browser
the companion falls back to a copyable UPI link.

## Build

The APK is built without Gradle, using only the Android command-line tools:

Requires JDK 17 and Android SDK Platform 34 + Build-Tools 34.0.0 (`ANDROID_HOME` or
`ANDROID_SDK_ROOT`).

```bash
JAVA_HOME=/path/to/jdk17 ANDROID_HOME=/path/to/android-sdk ./android/scripts/build.sh
```

The signed demo APK is written to `public/downloads/WarmConnectField.apk` so GitHub Pages serves
it at `/warmconnect/downloads/WarmConnectField.apk`.

> The signing key in `android/field-demo.keystore` is a public demo key (password
> `warmconnect`). Never use it for a production release.
