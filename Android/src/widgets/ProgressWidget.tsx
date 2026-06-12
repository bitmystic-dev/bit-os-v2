import { RetroWindow } from "@/components/RetroWindow";
import { Coins, Zap, Trophy } from "lucide-react";
import { useBitSys, levelFromXp, rankFromXp, xpForLevel } from "@/lib/bitsys";

export function ProgressWidget() {
  const xp = useBitSys((s) => s.xp);
  const coins = useBitSys((s) => s.coins);
  const lvl = levelFromXp(xp);
  const cur = xpForLevel(lvl);
  const next = xpForLevel(lvl + 1);
  const pct = Math.min(100, Math.round(((xp - cur) / Math.max(1, next - cur)) * 100));
  const rank = rankFromXp(xp);

  return (
    <RetroWindow title="progress.sys" subtitle={`rank ${rank.name.toLowerCase()}`}>
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-md border border-border p-2 bg-secondary/40">
            <div className="flex items-center justify-between text-[10px] font-mono opacity-70">
              <span>LEVEL</span><Trophy className="h-3 w-3" />
            </div>
            <div className="mt-1 font-display text-2xl text-primary">{lvl}</div>
          </div>
          <div className="rounded-md border border-border p-2 bg-secondary/40">
            <div className="flex items-center justify-between text-[10px] font-mono opacity-70">
              <span>XP</span><Zap className="h-3 w-3" />
            </div>
            <div className="mt-1 font-display text-2xl text-primary">{xp}</div>
          </div>
          <div className="rounded-md border border-border p-2 bg-secondary/40">
            <div className="flex items-center justify-between text-[10px] font-mono opacity-70">
              <span>COINS</span><Coins className="h-3 w-3" />
            </div>
            <div className="mt-1 font-display text-2xl text-accent">{coins}</div>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] font-mono opacity-70 mb-1">
            <span>lvl {lvl}</span><span>{xp - cur}/{next - cur} → lvl {lvl + 1}</span>
          </div>
          <div className="h-2.5 border border-border bg-muted overflow-hidden rounded-sm">
            <div className="h-full bg-primary transition-[width] duration-500" style={{ width: pct + "%" }} />
          </div>
        </div>
      </div>
    </RetroWindow>
  );
}
