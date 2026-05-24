import { RetroWindow } from "@/components/RetroWindow";
import { Music, Play, Pause, SkipBack, SkipForward, Loader2 } from "lucide-react";
import { usePlayer } from "@/lib/music/player";
import { Link } from "@tanstack/react-router";

export function MusicWidget() {
  const p = usePlayer();
  const pct = p.duration ? (p.position / p.duration) * 100 : 0;
  return (
    <RetroWindow title="bitmusic.exe" icon={<Music className="h-3.5 w-3.5" />}>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 rounded-md bg-gradient-to-br from-primary via-accent to-glow border border-border shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate">{p.current?.title ?? "Nothing playing"}</div>
          <div className="text-xs opacity-60 truncate">{p.current?.artist ?? <Link to="/music" className="underline">add tracks →</Link>}</div>
          <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2">
        <button className="bitos-btn !px-2" onClick={p.prev} disabled={!p.queue.length} aria-label="Prev"><SkipBack className="h-4 w-4" /></button>
        <button className="bitos-btn !px-3" onClick={p.toggle} disabled={!p.queue.length} aria-label="Play">
          {p.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : p.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button className="bitos-btn !px-2" onClick={p.next} disabled={!p.queue.length} aria-label="Next"><SkipForward className="h-4 w-4" /></button>
      </div>
    </RetroWindow>
  );
}
