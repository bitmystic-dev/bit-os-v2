import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useAuth } from "@/contexts/AuthContext";
import { usePlayer, type Track } from "@/lib/music/player";
import { useLibrary, addUrlTrack, deleteTrack, uploadAudioTrack } from "@/lib/music/library";
import { Play, Pause, SkipBack, SkipForward, Upload, Plus, Trash2, Music, Shuffle, Repeat, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/music")({
  component: MusicPage,
  head: () => ({ meta: [{ title: "Music — BitOS" }] }),
});

function fmt(s: number) {
  if (!isFinite(s) || s <= 0) return "0:00";
  const m = Math.floor(s / 60); const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
}

function MusicPage() {
  const { user } = useAuth();
  const { tracks, loading } = useLibrary(user?.id ?? null);
  const p = usePlayer();
  const [url, setUrl] = useState(""); const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function onAddUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !url.trim()) return;
    setBusy(true);
    try { await addUrlTrack(user.id, url.trim(), title.trim() || undefined); setUrl(""); setTitle(""); }
    catch (e: any) { alert(e?.message ?? "Failed"); }
    finally { setBusy(false); }
  }
  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file || !user) return;
    setUploadPct(0);
    try { await uploadAudioTrack(user.id, file, setUploadPct); }
    catch (err: any) { alert(err?.message ?? "Upload failed"); }
    finally { setUploadPct(null); if (fileRef.current) fileRef.current.value = ""; }
  }

  const playFrom = (i: number) => p.play(tracks, i);

  return (
    <PageShell title="music" subtitle="bitmusic.exe — uploads + url library">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <RetroWindow title="now.playing" icon={<Music className="h-3.5 w-3.5" />} className="lg:col-span-1">
          <div className="flex flex-col items-center gap-3">
            <div className="h-32 w-32 rounded-md bg-gradient-to-br from-primary via-accent to-glow border border-border" />
            <div className="text-center min-w-0 w-full">
              <div className="text-sm font-medium truncate">{p.current?.title ?? "—"}</div>
              <div className="text-xs opacity-60 truncate">{p.current?.artist ?? (p.current ? "unknown" : "nothing queued")}</div>
            </div>
            <input
              type="range" min={0} max={p.duration || 0} step={0.5} value={p.position}
              onChange={(e) => p.seek(Number(e.target.value))}
              className="w-full" disabled={!p.current}
            />
            <div className="flex justify-between w-full font-mono text-[10px] opacity-60">
              <span>{fmt(p.position)}</span><span>{fmt(p.duration)}</span>
            </div>
            <div className="flex items-center gap-2">
              <button className="bitos-btn !px-2" onClick={() => p.setShuffle(!p.shuffle)} aria-label="Shuffle">
                <Shuffle className={`h-4 w-4 ${p.shuffle ? "text-primary" : ""}`} />
              </button>
              <button className="bitos-btn !px-2" onClick={p.prev} disabled={!p.queue.length}><SkipBack className="h-4 w-4" /></button>
              <button className="bitos-btn !px-3 !bg-primary !text-primary-foreground" onClick={p.toggle} disabled={!p.queue.length}>
                {p.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : p.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button className="bitos-btn !px-2" onClick={p.next} disabled={!p.queue.length}><SkipForward className="h-4 w-4" /></button>
              <button className="bitos-btn !px-2" onClick={() => p.setRepeat(p.repeat === "off" ? "all" : p.repeat === "all" ? "one" : "off")} aria-label="Repeat">
                <Repeat className={`h-4 w-4 ${p.repeat !== "off" ? "text-primary" : ""}`} />
                {p.repeat === "one" && <span className="ml-0.5 text-[8px] font-mono">1</span>}
              </button>
            </div>
            {p.error && <div className="text-xs text-destructive">{p.error}</div>}
          </div>
        </RetroWindow>

        <RetroWindow title="add.track" className="lg:col-span-2">
          <form onSubmit={onAddUrl} className="space-y-2">
            <input
              className="w-full bg-input/40 rounded-md border border-border px-3 py-2 text-sm font-mono"
              placeholder="https://… direct audio url" value={url} onChange={(e) => setUrl(e.target.value)}
            />
            <div className="flex gap-2">
              <input
                className="flex-1 bg-input/40 rounded-md border border-border px-3 py-2 text-sm"
                placeholder="title (optional)" value={title} onChange={(e) => setTitle(e.target.value)}
              />
              <button className="bitos-btn !bg-primary !text-primary-foreground" disabled={busy || !url.trim()}>
                <Plus className="h-4 w-4 mr-1" /> add url
              </button>
            </div>
          </form>
          <div className="mt-3 pt-3 border-t border-border">
            <input ref={fileRef} type="file" accept="audio/*" onChange={onUpload} className="hidden" />
            <button className="bitos-btn" onClick={() => fileRef.current?.click()} disabled={uploadPct !== null}>
              <Upload className="h-4 w-4 mr-1" /> {uploadPct !== null ? `uploading ${Math.round(uploadPct * 100)}%` : "upload audio file"}
            </button>
            {uploadPct !== null && (
              <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${Math.round(uploadPct * 100)}%` }} />
              </div>
            )}
          </div>
        </RetroWindow>

        <RetroWindow title="library" subtitle={`${tracks.length} tracks`} className="lg:col-span-3">
          {loading ? (
            <div className="py-6 text-center text-xs font-mono opacity-60">loading library…</div>
          ) : tracks.length === 0 ? (
            <div className="py-6 text-center text-xs font-mono opacity-60">// empty. add a url or upload a file above.</div>
          ) : (
            <ul className="divide-y divide-border">
              {tracks.map((t: Track, i) => (
                <li key={t.id} className="flex items-center gap-2 py-2">
                  <button onClick={() => playFrom(i)} className="bitos-btn !px-2" aria-label="Play">
                    {p.current?.id === t.id && p.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm truncate">{t.title}</div>
                    <div className="text-[10px] font-mono opacity-60 truncate">{t.source} · {t.artist ?? "—"}</div>
                  </div>
                  <button className="bitos-btn !px-2" onClick={() => user && deleteTrack(user.id, t)} aria-label="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </RetroWindow>
      </div>
    </PageShell>
  );
}
