# BitOS — Android (Capacitor) build

This project is wired for Capacitor. The web app and the Android shell share the same codebase.

## One-time setup (your machine)

Requires Node + JDK 17 + Android Studio (with an SDK platform installed).

```bash
bun install
bun run build              # produces dist/
npx cap add android        # creates the ./android native project (first time only)
npx cap sync android       # copies dist/ into the native project
npx cap open android       # opens Android Studio — Build > Build APK
```

## Day-to-day

After any code change:

```bash
bun run build && npx cap sync android
```

Then hit ▶️ in Android Studio to run on a device/emulator.

## What works on device

- Splash screen, status bar, safe-area insets
- Hardware back button → router back / exit
- Local notifications (`@capacitor/local-notifications`) for upcoming events and due tasks. The first scheduled notification triggers the OS permission prompt.
- Keyboard insets (input fields lift above the keyboard)
- Firebase auth + Firestore sync (habits live under `users/{uid}/habits/{habitId}`)

## App identity

Edit `capacitor.config.ts` to change `appId` / `appName` before your first `cap add android`.
Drop your launcher icon and splash into `android/app/src/main/res/` after the native project is generated (or use `@capacitor/assets`).
