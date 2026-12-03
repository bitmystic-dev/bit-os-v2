# BitOS

BitOS is now developed as a standalone, native Android app in `native-android/`. Its Android APK contains the local Kotlin/Compose application; it does not load the old website or a remote development URL. The original React/Vite web project stays in the repository as the legacy BitOS web version.

The Android package name is `app.bitos.mobile`. The app keeps BitOS's dark purple pixel-inspired identity and provides Home, Focus, Groups, Block, and Profile areas. There are no subscriptions or paywalls.

## Open and build the Android app

1. Install Android Studio with Android SDK Platform 36 and JDK 17.
2. Open the `native-android/` directory in Android Studio and let the checked-in Gradle wrapper download Gradle 8.13 and sync.
3. The supplied Firebase Android file is included at `app/google-services.json`. Add the signing-key SHA-1 and refresh that file as described in [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md) before running GitHub Actions.
4. Use **Build → Build APK(s)** in Android Studio. The debug APK is written under `native-android/app/build/outputs/apk/debug/`. From Windows PowerShell, `native-android\gradlew.bat -p native-android assembleDebug assembleRelease` builds both variants. Release requires the signing environment values documented in `ANDROID_FIREBASE_SETUP.md` to produce an installable signed APK.

No production build, Gradle build, APK build, or emulator test was run during this handoff.

## Focus and device permissions

Focus timer and session history work locally without a network connection. Countdown completion uses Android alarms and a notification; exact alarm access and notification permission are optional and can be enabled from Focus. Schedules use local device time and can activate configured app blocking while the accessibility service is enabled.

App, YouTube, and Chrome restrictions use Android AccessibilityService because Android has no general API for another app's foreground content. The service checks the foreground package and reads visible text only inside YouTube when YouTube mode is on, or Chrome's visible address field when Chrome mode is on. It does not send accessibility content or installed-app lists to BitOS servers. Android displays a dedicated accessibility setup screen before enabling this capability. YouTube and Chrome change their interfaces; selective YouTube channel and Chrome address detection is best-effort and must be checked on the target devices. Chrome page contents and other browsers are not inspected.

## Google sign-in and Focus Groups

Google is the only sign-in provider in the Android app. Firebase project setup is manual; do not put OAuth secrets or service-account keys in the app. See [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md).

Group documents, invite codes, reactions, personal session records, and weekly leaderboard reads use Firestore. Public discovery exposes only a small group index. The trusted Cloud Function in `functions/src/index.ts` validates completed sessions and writes weekly totals. Deploy that function from a trusted Firebase CLI environment before expecting group totals to update. The app does not include demo members.

This V1 does not yet implement reliable cross-device presence/current active-session indicators. Weekly totals are real server-aggregated data; the app currently shows completed-session totals and reactions, but not a live Focusing/On break/Offline status for every member.

## Firebase rules and admin claim

- Copy [`firestore.rules`](firestore.rules) into **Firebase Console → Firestore Database → Rules**, review, then publish manually.
- This Android version does not use Realtime Database or Firebase Storage, so no RTDB or Storage rules file is required.
- The app has no admin dashboard. A user whose trusted Firebase Authentication custom token contains `admin: true` can open the Admin Page, which says only **Coming Soon**.
- To assign the claim, use the trusted Admin SDK script and instructions in [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md). Never set an `admin` field in a client profile document.

## GitHub Actions APK workflow

The local workflow is [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml). After you push the repository yourself:

1. Open the repository's **Actions** tab.
2. Choose **Build BitOS Android APKs** → **Run workflow**.
3. Open the completed run and download the **BitOS-debug-apk** and **BitOS-release-apk** artifacts.

It builds the standalone Android app directly with Gradle; it does not install root web dependencies or bundle the legacy website. The Firebase app config is stored at `native-android/app/google-services.json`. Before running Actions, create a stable signing key, register its SHA-1 in Firebase, and add these GitHub Actions repository secrets: `BITOS_SIGNING_KEYSTORE_B64`, `BITOS_SIGNING_STORE_PASSWORD`, `BITOS_SIGNING_KEY_ALIAS`, and `BITOS_SIGNING_KEY_PASSWORD`. The same private key signs both variants, so Firebase can verify sign-in for each. See [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md). The workflow uploads `BitOS.debug.apk` and `BitOS.apk` as separate artifacts.

## Legacy web version

The root React/Vite files and their existing web identity remain in place as the legacy web version. To open that version locally, install the existing root dependencies and run `npm run dev`; this has no connection to the native Android APK. Android UI development and builds should be done under `native-android/`.
