/**
 * Music URL resolver.
 *
 * Currently supports: direct audio URLs (returns metadata-only proxy passthrough).
 * Adapter slots reserved for: tidal, uploaded.
 * Streams are NOT proxied through the worker (bandwidth + cost) — clients fetch
 * the resolved URL directly. We only return signed/normalized URLs + metadata.
 */
import { createFileRoute } from "@tanstack/react-router";

const ALLOWED_HOSTS = new Set<string>([
  // user-managed direct sources
  // add hosts you control / trust:
  "firebasestorage.googleapis.com",
  "storage.googleapis.com",
]);

export const Route = createFileRoute("/api/public/music/resolve")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: any;
        try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
        const source = String(body?.source ?? "url");
        const ref = String(body?.ref ?? "");
        if (!ref) return json({ error: "missing ref" }, 400);

        try {
          if (source === "url") {
            const u = new URL(ref);
            // Direct URLs that point at known media hosts get a longer cache;
            // arbitrary https stays usable but caller must handle CORS itself.
            return json({
              ok: true,
              source: "url",
              url: u.toString(),
              streamable: u.protocol === "https:",
              trusted: ALLOWED_HOSTS.has(u.hostname),
              expiresAt: null,
            });
          }
          if (source === "upload") {
            // ref is a Firebase Storage download URL passed from client.
            return json({ ok: true, source: "upload", url: ref, streamable: true, trusted: true, expiresAt: null });
          }
          if (source === "tidal") {
            // STUB — requires real credentials. Returns 501 so client can fall back.
            return json({ ok: false, error: "tidal_not_configured", message: "TIDAL adapter not enabled" }, 501);
          }
          return json({ error: "unknown source" }, 400);
        } catch (e: any) {
          return json({ error: "resolve_failed", message: e?.message }, 500);
        }
      },
      OPTIONS: async () => new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      }),
    },
  },
});

function json(o: any, status = 200) {
  return new Response(JSON.stringify(o), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
}
