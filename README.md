# BitOS Android

This repository builds the BitOS Android application. React + Vite owns the application UI, Capacitor packages the compiled UI into the APK, and Kotlin provides Android services through the `BitOSNative` plugin. The application ID remains `app.bitos.mobile`.

The Vite root is `mobile/` and the APK's local web assets are built into `dist-mobile/`. The Capacitor configuration has no remote `server.url`; production APKs load the locally bundled React app. The old standalone website files remain untouched for your manual review and are not used as this app's Vite entry.

## Android development

- Install dependencies with `bun install`.
- Run `npm run dev` for the mobile React UI at `http://localhost:8081/`.
- For Android live reload, start the Vite server and run `npx cap run android -l --external --port 8081`.
- Run `npm run android:sync` to build the mobile web assets and sync them into the Capacitor Android project.
- Open `native-android/` in Android Studio. The Gradle wrapper uses Gradle 8.13, AGP 8.13.0, Kotlin 2.2.21 and compileSdk 36.

Do not use the root website `index.html` as the Capacitor entry. Vite is configured to use `mobile/index.html`; the app's React entry is `src/mobile/main.tsx`.

## Android dependency compatibility

The failing configuration used Compose libraries without explicit versions through Compose BOM `2026.11.01`. That BOM selected Material 3 `1.5.0` and Compose UI/Foundation/Animation `1.13.0`, which are newer than the project's AGP 8.13.0 / compileSdk 36 toolchain supports. This Android app now has no Compose UI, so the Compose BOM, Compose artifacts and Compose compiler plugin were removed instead of retaining unused UI dependencies. There is no Gradle version catalog in this project. The Android app keeps AGP 8.13.0, Gradle 8.13, Kotlin 2.2.21 and compileSdk 36; its remaining AndroidX dependencies are declared in `native-android/app/build.gradle.kts`.

The prior `androidx.core:core-ktx:1.16.0` declaration remains. The reported `core-ktx/core:1.19.0` was not a direct declaration in the current app Gradle file; it came through the incompatible resolved dependency graph. Removing the Compose graph removes that path. Signing configuration and Firebase SHA-1 registration were left as provided.

## Native functionality

`native-android/app/src/main/java/app/bitos/mobile/bridge/BitOSNativePlugin.kt` connects React to Kotlin timer state, schedules, tags, installed apps, block preferences, permission screens and Google Credential Manager. The AccessibilityService enforces app and supported YouTube/Chrome restrictions and draws the floating focus timer. Google Credential Manager returns an ID token to the Firebase JavaScript SDK, so Auth and Firestore use one Firebase identity.

Focus timer and local history work offline. Firebase group data, invitations, reactions and server-aggregated weekly totals require connectivity. Group presence and current active-session indicators are not implemented. YouTube and Chrome checks depend on labels exposed by their Accessibility trees, which can change between app versions.

## Firebase and signing

The Firebase project remains `bitos-auth`; the Android configuration is `native-android/app/google-services.json`. See [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md) for Google sign-in setup, the required signing certificate fingerprint, Firebase rules, Cloud Function deployment and admin claim instructions. Do not commit private keys or signing material.

## APK workflow

Run either GitHub Actions workflow manually from the Actions tab:

- `.github/workflows/android-debug.yml` builds the debug APK and uploads `BitOS.debug.apk` as `BitOS-debug-apk`.
- `.github/workflows/android-stable.yml` builds the signed release APK and uploads `BitOS.apk` as `BitOS-stable-apk`.

Both workflows bundle the local React app and use the existing `BITOS_SIGNING_*` repository secrets. They have not been run from this workspace.

## Legacy website files

The standalone website sources are not deleted in this change. They are not part of the Android Vite entry/build; see the final handoff message for the paths you can review and remove manually.
