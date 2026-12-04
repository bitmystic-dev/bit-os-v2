# BitOS Android app

The Android app uses the React UI at `mobile/index.html`; Capacitor bundles `dist-mobile` into `native-android/app/src/main/assets/public`. The old standalone website entry is not used or loaded by the Android build. Its files remain in the working tree for your manual review.

## Local Android development

1. Start Vite with `npm run dev` (the mobile app is served at `http://localhost:8081/`).
2. In another terminal, run `npx cap run android -l --external --port 8081` to install/run the Android app against the LAN Vite server. Allow port 8081 through the device firewall and put the computer and phone on the same network. Capacitor's initial run installs the native shell; later React and CSS edits hot reload without a new APK build.
3. To return to local bundled assets, stop live reload and run `npm run android:sync`. Release builds use `dist-mobile`; they do not use a development server.
4. Open `native-android/` in Android Studio or use the Gradle wrapper there when you choose to build.

The React screen/navigation state lives in `src/mobile/`. Kotlin remains responsible for timer persistence, alarms, notification permission requests, installed-app enumeration, the AccessibilityService, app restrictions, and the collapsible Android timer overlay. `BitOSNativePlugin` is the bridge. Google Credential Manager returns an ID token to the React Firebase SDK, so Firestore and Firebase Auth share one signed-in Firebase UID.

The mobile UI reuses `src/styles.css` tokens and BitOS's retro title bars, colours, and window treatments, with a mobile bottom bar and touch-sized controls. To keep the Android bundle offline-capable, the mobile Vite config strips the source stylesheet's Google Fonts import; Android uses the declared local monospace fallback rather than fetching VT323.

The former Compose activity was removed from the Android app. The native Gradle module no longer declares the Compose BOM or Compose dependencies; React is the single screen/UI layer. The project retains AGP 8.13.0, Gradle 8.13, Kotlin 2.2.21 and compileSdk 36.

- Existing Firebase Google sign-in, Firestore, and admin claim steps: see [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md).
- Launcher icons are generated from the existing root `BitOS_Logo.png` by `native-android/scripts/generate-icons.ps1`.
- GitHub Actions workflows: manually dispatch `.github/workflows/android-debug.yml` for `BitOS.debug.apk` or `.github/workflows/android-stable.yml` for the signed stable `BitOS.apk` artifact.

## Android limitations

- Accessibility permission must be enabled by the user in Android Settings. Android does not allow BitOS to silently grant it.
- YouTube and Chrome restriction detection uses the visible accessibility hierarchy. YouTube redesigns, hidden text, WebView content, or unrecognized labels may make a channel or URL impossible to identify; in strict Chrome mode, an unreadable address is blocked with an explanation.
- Scheduled restrictions are restored from local schedules and alarms. Android may defer inexact alarms if exact-alarm access is unavailable; the app routes users to the system permission screen when needed.
- Cloud weekly group totals are written by the existing Firebase Cloud Function after a completed session is saved. Deploy `functions/` and the documented Firestore rules separately in Firebase.
