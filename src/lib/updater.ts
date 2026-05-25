/**
 * BitOS remote updater — polls GitHub raw for version.json + whatsnew.json.
 * "Remind me later" suppresses the modal for the rest of the calendar day.
 */
const VERSION_URL = "https://raw.githubusercontent.com/bitmystic-dev/bitos/refs/heads/main/version.json";
const WHATSNEW_URL = "https://raw.githubusercontent.com/bitmystic-dev/bitos/refs/heads/main/whatsnew.json";
const SNOOZE_KEY = "bitos:update-snooze";

export type RemoteVersion = {
  version: string;
  apkUrl: string;
  mandatory?: boolean;
};

export type WhatsNew = {
  version: string;
  date?: string;
  title?: string;
  items: string[];
};

export async function getLocalVersion(): Promise<string> {
  try {
    const r = await fetch("/version.txt", { cache: "no-store" });
    return (await r.text()).trim().replace(/^v/, "");
  } catch { return "0.0.0"; }
}

export async function getRemote(): Promise<{ version: RemoteVersion; whatsnew: WhatsNew } | null> {
  try {
    const [v, w] = await Promise.all([
      fetch(VERSION_URL, { cache: "no-store" }).then((r) => r.json()),
      fetch(WHATSNEW_URL, { cache: "no-store" }).then((r) => r.json()).catch(() => ({ version: "", items: [] })),
    ]);
    if (!v?.version) return null;
    return { version: v as RemoteVersion, whatsnew: w as WhatsNew };
  } catch (e) {
    console.warn("[updater] fetch failed", e);
    return null;
  }
}

/** Semver-ish compare (a > b ? 1 : a < b ? -1 : 0). Ignores pre-release tags. */
export function cmpVersion(a: string, b: string): number {
  const parse = (s: string) => s.replace(/^v/, "").split(/[.-]/).map((x) => Number(x) || 0);
  const pa = parse(a), pb = parse(b);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const da = pa[i] ?? 0, db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function isSnoozed(version: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    if (!raw) return false;
    const { v, day } = JSON.parse(raw);
    return v === version && day === todayKey();
  } catch { return false; }
}

export function snooze(version: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SNOOZE_KEY, JSON.stringify({ v: version, day: todayKey() }));
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
}

export async function openInBrowser(url: string) {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      // Use dynamic require so missing optional plugin doesn't fail typecheck.
      const mod: any = await (new Function("s", "return import(s)") as any)("@capacitor/browser").catch(() => null);
      if (mod?.Browser) { await mod.Browser.open({ url }); return; }
    }
  } catch {}
  window.open(url, "_blank", "noopener,noreferrer");
}
