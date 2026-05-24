/**
 * Update checker. Compares installed version (public/version.txt or Capacitor App.getInfo)
 * with the latest from the proxy. Triggers download via APK URL.
 */
import { proxy, type VersionInfo } from "@/lib/proxy/client";
import { Capacitor } from "@capacitor/core";

const SEEN_KEY = "bitos:lastSeenVersion";
const SKIP_KEY = "bitos:skippedVersion";
const BACKEND_URL = "https://bitos-backend.lovable.app";

export type UpdateStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "up-to-date"; installed: string; latest: VersionInfo }
  | { state: "available"; installed: string; latest: VersionInfo }
  | { state: "error"; message: string };

export async function getInstalledVersion(): Promise<string> {
  // Native: ask Capacitor App
  if (Capacitor.isNativePlatform()) {
    try {
      const { App } = await import("@capacitor/app");
      const info = await App.getInfo();
      return info.version || "0.0.0";
    } catch {}
  }
  try {
    const versionUrl = Capacitor.isNativePlatform()
      ? `${BACKEND_URL}/version.txt`
      : "/version.txt";
    const res = await fetch(versionUrl, { cache: "no-store" });
    return (await res.text()).trim().replace(/^v/i, "");
  } catch { return "0.0.0"; }
}

/** Semver-ish compare. Returns >0 if a>b, <0 if a<b. Accepts "1.2.3-alpha". */
export function compareVersions(a: string, b: string): number {
  const norm = (v: string) => v.replace(/^v/i, "").split("-")[0].split(".").map((n) => parseInt(n, 10) || 0);
  const A = norm(a), B = norm(b);
  const len = Math.max(A.length, B.length);
  for (let i = 0; i < len; i++) {
    const x = A[i] ?? 0, y = B[i] ?? 0;
    if (x !== y) return x - y;
  }
  return 0;
}

export async function checkForUpdate(): Promise<UpdateStatus> {
  try {
    const [installed, latest] = await Promise.all([getInstalledVersion(), proxy.version()]);
    if (!latest.version) return { state: "error", message: "Invalid version data" };
    const cmp = compareVersions(latest.version, installed);
    if (cmp > 0) return { state: "available", installed, latest };
    return { state: "up-to-date", installed, latest };
  } catch (e: any) {
    return { state: "error", message: e?.message ?? "Update check failed" };
  }
}

export function shouldShowWhatsNew(currentVersion: string): boolean {
  if (typeof window === "undefined") return false;
  const seen = localStorage.getItem(SEEN_KEY);
  return seen !== currentVersion;
}
export function markVersionSeen(currentVersion: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SEEN_KEY, currentVersion);
}
export function skipVersion(v: string) {
  localStorage.setItem(SKIP_KEY, v);
}
export function isVersionSkipped(v: string) {
  return localStorage.getItem(SKIP_KEY) === v;
}

/** Download APK. On Android opens the system downloader; on web opens in new tab. */
export async function downloadApk(url: string, onProgress?: (p: number) => void) {
  if (Capacitor.isNativePlatform()) {
    // Use Browser plugin to open download — Android handles APK install via system prompt.
    try {
      const { App } = await import("@capacitor/app");
      await App.exitApp; // noop reference; ensure plugin loaded
    } catch {}
    try {
      // Stream download to file so we can show progress, then trigger intent.
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      const total = Number(res.headers.get("Content-Length") || 0);
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;
        if (total) onProgress?.(loaded / total);
      }
      const blob = new Blob(chunks as BlobPart[]);
      const buf = await blob.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      const filename = `bitos-update-${Date.now()}.apk`;
      const saved = await Filesystem.writeFile({
        path: filename,
        data: b64,
        directory: Directory.External,
      });
      // Open the file — system shows install dialog
      window.location.href = saved.uri;
      return saved.uri;
    } catch (e) {
      // Fallback: open URL in browser
      window.location.href = url;
      throw e;
    }
  } else {
    // Web: just open download link
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.click();
    return url;
  }
}
