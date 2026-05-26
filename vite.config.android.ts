/**
 * Android / Capacitor build config.
 *
 * Produces a plain SPA bundle suitable for Capacitor's webDir:
 *   dist-android/index.html
 *   dist-android/assets/*
 *
 * Differences from the default vite.config.ts:
 *   - Cloudflare Workers plugin DISABLED (no worker output, no dist/client+server split)
 *   - TanStack Start in SPA mode — prerenders `/` to `index.html` so all
 *     unknown paths fall back to the client router (perfect for Capacitor's
 *     file:// runtime where the OS has no server-side rewrite layer).
 *   - Output directory `dist-android/` so it doesn't clash with the web build.
 */
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  cloudflare: false,
  tanstackStart: {
    spa: {
      enabled: true,
      prerender: {
        enabled: true,
        outputPath: "/index.html",
        crawlLinks: false,
        retryCount: 0,
      },
      maskPath: "/",
    },
  },
  vite: {
    // Capacitor 8 serves the web bundle over http://localhost (not file://),
    // so absolute root paths work — no need for base: "./".
    build: {
      outDir: "dist-android",
      emptyOutDir: true,
    },
  },
});
