# BitOS — Android (Capacitor) build

BitOS now builds as a normal static SPA. The default build emits a root
`dist/index.html` with static assets, so the same output works for Capacitor,
Android packaging, and static hosting.

## Build output

| Command | Output |
| ------- | ------ |
| `bun run build` | `dist/index.html` + `dist/assets/` + copied static files |
| `bun run android:sync` | `bun run build` + `npx cap sync android` |
| `bun run android:open` | build + sync + open Android Studio |

`capacitor.config.ts` `webDir` points to `dist`.

## One-time setup

Requires Node + JDK 17 + Android Studio.

```bash
bun install
bun run build          # produces dist/index.html + assets/
npx cap add android    # first time only
npx cap sync android
npx cap open android   # Build > Build APK
```

## Day-to-day

```bash
bun run android:sync
# or
bun run android:open
```

## SPA behavior

The app uses TanStack Router in a client-side SPA build. Static files from
`public/` are copied into `dist/`, including `manifest.json`, `icons/`, and
`version.txt`. Firebase auth, Firestore sync, themes, reminders, notifications,
and existing BitOS functionality remain client-side and unchanged.
