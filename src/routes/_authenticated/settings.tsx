import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme, THEMES, WALLPAPERS, type ThemeName, type Wallpaper } from "@/contexts/ThemeContext";
import { getCustomWallpaper, setCustomWallpaper } from "@/components/WallpaperBackground";
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { getFbStorage } from "@/lib/firebase";
import { Upload, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  component: Settings,
  head: () => ({ meta: [{ title: "Settings — BitOS" }] }),
});

const ACCENTS = ["oklch(0.72 0.2 295)", "oklch(0.75 0.28 330)", "oklch(0.8 0.22 145)", "oklch(0.78 0.18 65)", "oklch(0.7 0.18 0)", "oklch(0.65 0.2 220)"];

function Settings() {
  const { user, signOut } = useAuth();
  const { theme, setTheme, custom, setCustom, reset } = useTheme();

  return (
    <PageShell title="settings" subtitle="config.sys">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <RetroWindow title="appearance.themes">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id as ThemeName)}
                className={`text-left rounded-md border p-3 hover:border-primary transition ${theme === t.id ? "border-primary ring-2 ring-ring" : "border-border"}`}
              >
                <div className="flex gap-1 mb-2">
                  {t.swatch.map((c, i) => (
                    <span key={i} className="h-5 w-5 rounded-full border border-border" style={{ background: c }} />
                  ))}
                </div>
                <div className="text-sm">{t.label}</div>
              </button>
            ))}
          </div>
        </RetroWindow>

        <RetroWindow title="appearance.wallpaper">
          <div className="grid grid-cols-3 gap-2">
            {WALLPAPERS.map((w) => (
              <button
                key={w.id}
                onClick={() => { setCustomWallpaper(null); setCustom({ wallpaper: w.id as Wallpaper }); }}
                className={`group relative aspect-video rounded-md overflow-hidden border ${!getCustomWallpaper() && custom.wallpaper === w.id ? "border-primary ring-2 ring-ring" : "border-border"}`}
              >
                <div className={`absolute inset-0 bitos-${w.id === "none" ? "none" : w.id}`} />
                <div className="absolute inset-x-0 bottom-0 bg-background/80 text-xs px-2 py-1 font-mono">{w.label}</div>
              </button>
            ))}
          </div>
          <WallpaperUpload />
        </RetroWindow>

        <RetroWindow title="appearance.accent">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCustom({ accent: null })}
              className={`h-9 w-9 rounded-full border-2 ${!custom.accent ? "border-foreground" : "border-border"}`}
              style={{ background: "conic-gradient(red,orange,yellow,green,cyan,blue,violet,red)" }}
              title="Theme default"
            />
            {ACCENTS.map((c) => (
              <button
                key={c}
                onClick={() => setCustom({ accent: c })}
                className={`h-9 w-9 rounded-full border-2 ${custom.accent === c ? "border-foreground" : "border-border"}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </RetroWindow>

        <RetroWindow title="appearance.custom">
          <div className="space-y-4">
            <label className="block">
              <div className="flex justify-between text-sm mb-1"><span>Border radius</span><span className="font-mono text-xs opacity-70">{custom.radius}px</span></div>
              <input type="range" min={0} max={24} value={custom.radius} onChange={(e) => setCustom({ radius: Number(e.target.value) })} className="w-full" />
            </label>
            <label className="block">
              <div className="flex justify-between text-sm mb-1"><span>Background blur</span><span className="font-mono text-xs opacity-70">{custom.blur}px</span></div>
              <input type="range" min={0} max={40} value={custom.blur} onChange={(e) => setCustom({ blur: Number(e.target.value) })} className="w-full" />
            </label>
            <label className="block">
              <div className="flex justify-between text-sm mb-1"><span>Window opacity</span><span className="font-mono text-xs opacity-70">{custom.opacity}%</span></div>
              <input type="range" min={40} max={100} value={custom.opacity} onChange={(e) => setCustom({ opacity: Number(e.target.value) })} className="w-full" />
            </label>
            <div>
              <div className="text-sm mb-1">Density</div>
              <div className="flex gap-2">
                {(["compact", "comfy", "spacious"] as const).map((d) => (
                  <button key={d} onClick={() => setCustom({ density: d })} className={`bitos-btn ${custom.density === d ? "!bg-primary !text-primary-foreground" : ""}`}>{d}</button>
                ))}
              </div>
            </div>
            <button onClick={reset} className="bitos-btn">reset to defaults</button>
          </div>
        </RetroWindow>

        <RetroWindow title="account" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-accent border border-border" />
            <div className="flex-1 min-w-0">
              <div className="font-display text-xl truncate">{user?.displayName || "operator"}</div>
              <div className="text-xs font-mono opacity-70 truncate">{user?.email}</div>
            </div>
            <button onClick={signOut} className="bitos-btn">sign out</button>
          </div>
        </RetroWindow>
      </div>
    </PageShell>
  );
}

function WallpaperUpload() {
  const { user } = useAuth();
  const [pct, setPct] = useState<number | null>(null);
  const [current, setCurrent] = useState<string | null>(getCustomWallpaper());
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file || !user) return;
    if (file.size > 8 * 1024 * 1024) { alert("Max 8MB"); return; }
    setPct(0);
    try {
      const path = `users/${user.id}/wallpapers/${Date.now()}-${file.name.replace(/[^a-z0-9._-]/gi, "_")}`;
      const r = storageRef(getFbStorage(), path);
      const task = uploadBytesResumable(r, file, { contentType: file.type });
      await new Promise<void>((res, rej) => {
        task.on("state_changed", (s) => setPct(s.bytesTransferred / s.totalBytes), rej, () => res());
      });
      const url = await getDownloadURL(task.snapshot.ref);
      setCustomWallpaper(url); setCurrent(url);
    } catch (e: any) { alert("Upload failed: " + (e?.message ?? "unknown")); }
    finally { setPct(null); if (fileRef.current) fileRef.current.value = ""; }
  }

  return (
    <div className="mt-3 pt-3 border-t border-border">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
      <div className="flex items-center gap-2">
        <button className="bitos-btn" onClick={() => fileRef.current?.click()} disabled={pct !== null}>
          <Upload className="h-4 w-4 mr-1" /> {pct !== null ? `${Math.round(pct * 100)}%` : "upload image"}
        </button>
        {current && (
          <button className="bitos-btn" onClick={() => { setCustomWallpaper(null); setCurrent(null); }}>
            <X className="h-4 w-4 mr-1" /> clear custom
          </button>
        )}
      </div>
      {current && (
        <div className="mt-2 aspect-video rounded-md overflow-hidden border border-border bg-cover bg-center"
             style={{ backgroundImage: `url(${current})` }} />
      )}
    </div>
  );
}
