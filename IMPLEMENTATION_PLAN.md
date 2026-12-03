# BitOS native Android V1

## Repository findings

- The repository already contains the BitOS React/Vite web app and a Capacitor config. The web source is the legacy web version and has been left unchanged by this native V1 handoff.
- Windows treats `Android/` and `android/` as the same directory. A pre-existing uppercase `Android/` deletion in the working tree was preserved. The standalone native app is therefore in `native-android/` and does not depend on root React, Vite, Capacitor, or the old `dist/` output.
- The existing Firebase project is `bitos-auth`, and the supplied Android config now lives at `native-android/app/google-services.json`. It matches `app.bitos.mobile`. The current config contains a Web OAuth client only; Firebase must be given the stable GitHub signing key's SHA-1, then its refreshed config replaces this file before sign-in builds can succeed.
- The app is implemented in Kotlin with Jetpack Compose, Firebase Android Auth/Firestore SDKs, Credential Manager Google ID, native AlarmManager scheduling, and an AccessibilityService for app/site checks.

## Delivered structure

- Native app navigation and product screens: Home, Focus, Groups, Block, Profile, plus the claim-gated Admin page.
- Timestamp-based local countdown/stopwatch, pauses/break count, editable schedules, local session history/tags/notes, and optional signed-in Firestore session sync.
- Firestore group create/discover/join by public visibility or invite code, member management for owners, realtime group/membership/leaderboard/reaction listeners, and reaction rate limits in rules.
- A trusted Cloud Function validates submitted completed sessions and alone writes weekly group totals using Monday UTC boundaries.
- Native blocking preferences, safety-filtered launchable app picker, Accessibility-service setup description, blocking overlay, YouTube channel heuristics, Chrome address checks, and a collapsible timer widget.
- Trusted Admin SDK claim utility, Firestore rules, Android launcher assets from the existing logo, and a manual GitHub Actions workflow for separately named debug and release APKs, signed with the Actions keystore secrets.

## Constraints and verification boundary

- No Gradle build, APK build, production build, emulator run, Firebase deploy, or GitHub action was run, per the user's final instructions.
- Google sign-in and cloud data require manual Firebase Console setup documented in `ANDROID_FIREBASE_SETUP.md`.
- Accessibility-based YouTube and Chrome detection is best-effort because those apps can change their accessibility labels and view identifiers. The APK and target-device permissions need the user's own device check.
- Cross-device presence/current member activity, RTDB presence, and RTDB/Storage rules are not included. The Groups UI does not fabricate member data.
- Group weekly totals require deployment of `functions/src/index.ts`; the app cannot update those protected records directly.
