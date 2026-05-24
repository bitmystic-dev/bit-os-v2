import { createFileRoute } from "@tanstack/react-router";

const SOURCE = "https://raw.githubusercontent.com/bitmystic-dev/bitos-updates/main/version.json";

// Tiny in-memory cache per worker isolate (5 min)
let cache: { at: number; body: string } | null = null;
const TTL = 5 * 60 * 1000;

export const Route = createFileRoute("/api/public/version")({
  server: {
    handlers: {
      GET: async () => {
        try {
          if (cache && Date.now() - cache.at < TTL) {
            return new Response(cache.body, {
              status: 200,
              headers: jsonHeaders(true),
            });
          }
          const res = await fetch(SOURCE, {
            headers: { "User-Agent": "bitos-proxy/1.0", Accept: "application/json" },
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) throw new Error(`upstream ${res.status}`);
          const raw = await res.json();
          // normalize
          const body = JSON.stringify({
            version: String(raw.version ?? raw.latest ?? "").trim(),
            apkUrl: String(raw.apkUrl ?? raw.apk_url ?? raw.url ?? ""),
            whatsNewUrl: String(raw.whatsNewUrl ?? raw.whats_new_url ?? raw.changelogUrl ?? ""),
            whatsNew: raw.whatsNew ?? raw.changelog ?? null,
            releasedAt: raw.releasedAt ?? raw.released_at ?? null,
            mandatory: !!raw.mandatory,
            fetchedAt: Date.now(),
          });
          cache = { at: Date.now(), body };
          return new Response(body, { status: 200, headers: jsonHeaders(false) });
        } catch (e: any) {
          // serve stale if we have it
          if (cache) {
            return new Response(cache.body, { status: 200, headers: jsonHeaders(true) });
          }
          return new Response(
            JSON.stringify({ error: "version_unavailable", message: e?.message ?? "unknown" }),
            { status: 503, headers: jsonHeaders(false) },
          );
        }
      },
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders() }),
    },
  },
});

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}
function jsonHeaders(stale: boolean) {
  return {
    "Content-Type": "application/json",
    "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    "X-Cache": stale ? "STALE" : "FRESH",
    ...corsHeaders(),
  };
}
