# BitOS — Android (Capacitor) build

The Android shell is a Capacitor wrapper around a **static SPA** export of
the BitOS web app. The default web build still ships as a Cloudflare Worker
(SSR) — Android uses a separate config that emits plain `index.html` +
`assets/*` so Capacitor's WebView can load it directly.

## Build outputs

| Target  | Command            | Output                              |
| ------- | ------------------ | ----------------------------------- |
| Web/SSR | `bun run build`    | `dist/` (Cloudflare Worker bundle)  |
| Android | `bun run build:android` | `dist-android/client/` (SPA: `index.html` + `assets/`) |

`capacitor.config.ts` `webDir` points to `dist-android/client`.

## One-time setup

Requires Node + JDK 17 + Android Studio.

```bash
bun install
bun run build:android      # produces dist-android/client/index.html + assets/
npx cap add android        # first time only
npx cap sync android
npx cap open android       # Build > Build APK
```

## Day-to-day

```bash
bun run android:sync       # build:android + cap sync android
# or
bun run android:open       # build + sync + open Android Studio
```

## How the SPA build works

`vite.config.android.ts`:
- Disables the Cloudflare Workers plugin (no `dist/server` split).
- Enables TanStack Start's SPA mode (`spa.enabled = true`) which prerenders
  `/` into a single `index.html` shell. All other routes resolve client-side
  via the TanStack Router, so deep links and refreshes work inside Capacitor.
- Outputs to `dist-android/` (kept separate from the web `dist/`).

Firebase auth, Firestore sync, themes, reminders, notifications, and every
existing BitOS feature run unchanged — only the build target differs.
