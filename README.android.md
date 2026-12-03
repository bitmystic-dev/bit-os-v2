# BitOS native Android app

The standalone Android project is in `native-android/`. It bundles the native Kotlin/Compose app and does not use the React/Vite web output.

- Android Studio setup and APK build: see [README.md](README.md).
- Existing Firebase Google sign-in, Firestore, and admin claim steps: see [ANDROID_FIREBASE_SETUP.md](ANDROID_FIREBASE_SETUP.md).
- Launcher icons are generated from the existing root `BitOS_Logo.png` by `native-android/scripts/generate-icons.ps1`.
- Manual APK CI workflow: `.github/workflows/android-apk.yml`.
