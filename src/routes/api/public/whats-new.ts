import { createFileRoute } from "@tanstack/react-router";

let cache: { at: number; url: string; body: string } | null = null;
const TTL = 10 * 60 * 1000;

export const Route = createFileRoute("/api/public/whats-new")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url).searchParams.get("url");
        if (!url) return json({ error: "missing url" }, 400);
        // only allow raw.githubusercontent.com to avoid SSRF
        let target: URL;
        try { target = new URL(url); } catch { return json({ error: "bad url" }, 400); }
        if (target.hostname !== "raw.githubusercontent.com") {
          return json({ error: "forbidden host" }, 403);
        }
        if (cache && cache.url === url && Date.now() - cache.at < TTL) {
          return new Response(cache.body, { status: 200, headers: textHeaders(true) });
        }
        try {
          const res = await fetch(target.toString(), {
            headers: { "User-Agent": "bitos-proxy/1.0" },
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) throw new Error(`upstream ${res.status}`);
          const body = await res.text();
          cache = { at: Date.now(), url, body };
          return new Response(body, { status: 200, headers: textHeaders(false) });
        } catch (e: any) {
          if (cache && cache.url === url) {
            return new Response(cache.body, { status: 200, headers: textHeaders(true) });
          }
          return json({ error: "fetch_failed", message: e?.message }, 503);
        }
      },
    },
  },
});

function json(o: any, status: number) {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
}
function textHeaders(stale: boolean) {
  return {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=600, stale-while-revalidate=3600",
    "Access-Control-Allow-Origin": "*",
    "X-Cache": stale ? "STALE" : "FRESH",
  };
}
