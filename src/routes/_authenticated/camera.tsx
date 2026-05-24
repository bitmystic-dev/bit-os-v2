import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { Camera, RefreshCw, Download, X, Aperture } from "lucide-react";
import { Capacitor } from "@capacitor/core";

export const Route = createFileRoute("/_authenticated/camera")({
  component: CameraPage,
  head: () => ({ meta: [{ title: "Camera — BitOS" }] }),
});

type Filter = "off" | "retro" | "vhs" | "noir" | "warm";

const FILTERS: { id: Filter; label: string; css: string }[] = [
  { id: "off",   label: "OFF",   css: "" },
  { id: "retro", label: "RETRO", css: "contrast(1.1) saturate(1.15) sepia(0.18) brightness(1.03)" },
  { id: "vhs",   label: "VHS",   css: "saturate(1.3) hue-rotate(-6deg) contrast(0.95) brightness(1.05)" },
  { id: "noir",  label: "NOIR",  css: "grayscale(1) contrast(1.2)" },
  { id: "warm",  label: "WARM",  css: "sepia(0.35) saturate(1.1) brightness(1.05)" },
];

function CameraPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [filter, setFilter] = useState<Filter>("retro");
  const [grain, setGrain] = useState(true);
  const [shot, setShot] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!active) { s.getTracks().forEach((t) => t.stop()); return; }
        setStream(s); setErr(null);
        if (videoRef.current) { videoRef.current.srcObject = s; await videoRef.current.play().catch(() => {}); }
      } catch (e: any) {
        setErr(e?.message ?? "Camera unavailable. Grant camera permission and try again.");
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  useEffect(() => () => { stream?.getTracks().forEach((t) => t.stop()); }, [stream]);

  const cssFilter = FILTERS.find((f) => f.id === filter)!.css;

  async function capture() {
    const v = videoRef.current, c = canvasRef.current; if (!v || !c) return;
    const w = v.videoWidth, h = v.videoHeight; if (!w || !h) return;
    c.width = w; c.height = h;
    const ctx = c.getContext("2d"); if (!ctx) return;
    ctx.filter = cssFilter || "none";
    if (facing === "user") { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = "none";
    // bloom: soft highlight overlay
    const grad = ctx.createRadialGradient(w/2, h/2, Math.min(w,h)/4, w/2, h/2, Math.max(w,h)/1.2);
    grad.addColorStop(0, "rgba(255,240,200,0.08)"); grad.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    // grain
    if (grain) {
      const img = ctx.getImageData(0, 0, w, h); const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * 18;
        d[i] += n; d[i+1] += n; d[i+2] += n;
      }
      ctx.putImageData(img, 0, 0);
    }
    const url = c.toDataURL("image/jpeg", 0.92);
    setShot(url);
  }

  async function saveShot() {
    if (!shot) return;
    if (Capacitor.isNativePlatform()) {
      try {
        const { Filesystem, Directory } = await import("@capacitor/filesystem");
        const b64 = shot.split(",")[1];
        const name = `bitos-${Date.now()}.jpg`;
        await Filesystem.writeFile({ path: `Pictures/BitOS/${name}`, data: b64, directory: Directory.External, recursive: true });
        alert(`Saved to Pictures/BitOS/${name}`);
      } catch (e: any) {
        alert("Save failed: " + (e?.message ?? "unknown"));
      }
    } else {
      const a = document.createElement("a"); a.href = shot; a.download = `bitos-${Date.now()}.jpg`; a.click();
    }
  }

  return (
    <PageShell title="camera" subtitle="retro.lens — bitos viewfinder">
      <RetroWindow title="viewfinder" icon={<Camera className="h-3.5 w-3.5" />}>
        <div className="relative aspect-[3/4] sm:aspect-video w-full bg-black rounded-md overflow-hidden border border-border">
          {err ? (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm">{err}</div>
          ) : (
            <video
              ref={videoRef} playsInline muted
              className="w-full h-full object-cover"
              style={{ filter: cssFilter, transform: facing === "user" ? "scaleX(-1)" : undefined }}
            />
          )}
          {grain && !err && <div className="pointer-events-none absolute inset-0 bitos-noise opacity-30" />}
          {/* corner brackets */}
          <div className="pointer-events-none absolute inset-3 border border-primary/30 rounded" />
        </div>

        <div className="mt-3 flex flex-wrap gap-2 items-center">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`bitos-btn !px-2 !text-[10px] ${filter === f.id ? "!bg-primary !text-primary-foreground" : ""}`}>
              {f.label}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-1 text-xs font-mono">
            <input type="checkbox" checked={grain} onChange={(e) => setGrain(e.target.checked)} /> grain
          </label>
        </div>

        <div className="mt-3 flex items-center justify-center gap-4">
          <button className="bitos-btn !px-3" onClick={() => setFacing(facing === "user" ? "environment" : "user")} aria-label="Flip">
            <RefreshCw className="h-5 w-5" />
          </button>
          <button
            className="h-16 w-16 rounded-full border-4 border-foreground flex items-center justify-center bg-primary text-primary-foreground active:scale-95 transition shrink-0"
            onClick={capture} aria-label="Shutter"
          >
            <Aperture className="h-7 w-7" />
          </button>
          <button className="bitos-btn !px-3" disabled={!shot} onClick={saveShot} aria-label="Save">
            <Download className="h-5 w-5" />
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </RetroWindow>

      {shot && (
        <div className="fixed inset-0 z-[280] bg-background/90 backdrop-blur p-4 flex items-center justify-center" onClick={() => setShot(null)}>
          <div className="max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <RetroWindow title="capture.jpg">
              <img src={shot} alt="capture" className="w-full rounded" />
              <div className="mt-3 flex justify-end gap-2">
                <button className="bitos-btn" onClick={() => setShot(null)}><X className="h-4 w-4 mr-1" /> discard</button>
                <button className="bitos-btn !bg-primary !text-primary-foreground" onClick={saveShot}>
                  <Download className="h-4 w-4 mr-1" /> save
                </button>
              </div>
            </RetroWindow>
          </div>
        </div>
      )}
    </PageShell>
  );
}
