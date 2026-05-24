/**
 * Frontend SDK for the BitOS proxy.
 * Always call the proxy — never hit upstream providers directly from app code.
 */
import { Capacitor } from "@capacitor/core";

const BACKEND_URL = "https://bitos-backend.lovable.app";

function getBase(): string {
  if (typeof window === "undefined") return "";
  const origin = Capacitor.isNativePlatform() ? BACKEND_URL : window.location.origin;
  return `${origin}/api/public`;
}

async function withRetry<T>(fn: () => Promise<T>, opts: { tries?: number; baseMs?: number } = {}): Promise<T> {
  const tries = opts.tries ?? 3;
  const baseMs = opts.baseMs ?? 400;
  let lastErr: any;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); }
    catch (e) {
      lastErr = e;
      if (i === tries - 1) break;
      await new Promise((r) => setTimeout(r, baseMs * Math.pow(2, i)));
    }
  }
  throw lastErr;
}

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 10000): Promise<T> {
  return withRetry(async () => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${getBase()}${path}`, { ...init, signal: ctrl.signal });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ""}`);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(t);
    }
  });
}

export type VersionInfo = {
  version: string;
  apkUrl: string;
  whatsNewUrl: string;
  whatsNew: string | null;
  releasedAt: string | null;
  mandatory: boolean;
  fetchedAt: number;
};

export const proxy = {
  async version(): Promise<VersionInfo> {
    return fetchJson<VersionInfo>("/version", { method: "GET" });
  },
  async whatsNew(url: string): Promise<string> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(`${getBase()}/whats-new?url=${encodeURIComponent(url)}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally { clearTimeout(t); }
  },
  async resolveMusic(source: "url" | "upload" | "tidal", ref: string): Promise<{ ok: boolean; url?: string; error?: string }> {
    return fetchJson("/music/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, ref }),
    });
  },
};
