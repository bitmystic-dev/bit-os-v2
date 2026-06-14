import { RetroWindow } from "@/components/RetroWindow";
import { CheckSquare, Flame, Trophy, Coins } from "lucide-react";
import { useBitStore, habitStreak, toISODate } from "@/lib/store";
import { useBitSys, levelFromXp, rankFromXp, xpForLevel } from "@/lib/bitsys";

/**
 * Unified system.stat — single source of truth for progression.
 * Merges legacy progress.sys (level / xp / coins / rank) into system.stat.
 * "DONE/DAY" is computed from today's completions only (local timezone)
 * and therefore resets automatically each day. Notes do NOT contribute.
 */
export function StatsWidget() {
  const tasks = useBitStore((s) => s.tasks);
  const habits = useBitStore((s) => s.habits);
  const xp = useBitSys((s) => s.xp);
  const coins = useBitSys((s) => s.coins);

  const today = toISODate();
  const tasksDoneToday = tasks.filter(
    (t) => t.completedAt && toISODate(new Date(t.completedAt)) === today,
  ).length;
  const habitsDoneToday = habits.filter((h) => h.history?.[today]).length;
  const doneToday = tasksDoneToday + habitsDoneToday;

  const topStreak = habits.reduce((m, h) => Math.max(m, habitStreak(h)), 0);
  const lvl = levelFromXp(xp);
  const cur = xpForLevel(lvl);
  const next = xpForLevel(lvl + 1);
  const pct = Math.min(100, Math.round(((xp - cur) / Math.max(1, next - cur)) * 100));
  const rank = rankFromXp(xp);

  const open = tasks.filter((t) => t.status !== "done").length;
  const done = tasks.filter((t) => t.status === "done").length;

  const cells = [
    { icon: Trophy,      label: "LEVEL",    value: lvl,        suffix: "",  bar: pct,                          color: "text-primary" },
    { icon: Coins,       label: "COINS",    value: coins,      suffix: "",  bar: Math.min(100, coins / 10),    color: "text-accent" },
    { icon: CheckSquare, label: "DONE/DAY", value: doneToday,  suffix: "",  bar: Math.min(100, doneToday * 20),color: "text-primary" },
    { icon: Flame,       label: "STREAK",   value: topStreak,  suffix: "d", bar: Math.min(100, topStreak * 5), color: "text-primary" },
  ];

  const empty = tasks.length === 0 && habits.length === 0;

  return (
    <RetroWindow title="system.stat" subtitle={empty ? "awaiting input" : `rank ${rank.name.toLowerCase()}`}>
      <div className="grid grid-cols-2 gap-3">
        {cells.map((s) => {
          const I = s.icon;
          return (
            <div key={s.label} className="rounded-md border border-border p-3 bg-secondary/40">
              <div className="flex items-center justify-between text-[10px] font-mono opacity-70">
                <span>{s.label}</span>
                <I className="h-3.5 w-3.5" />
              </div>
              <div className={`mt-1 font-display text-3xl ${s.color}`}>
                {s.value}
                <span className="text-base opacity-70">{s.suffix}</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${s.bar}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <div className="flex justify-between text-[10px] font-mono opacity-70 mb-1">
          <span>lvl {lvl} · {xp} xp</span>
          <span>{Math.max(0, xp - cur)}/{Math.max(1, next - cur)} → lvl {lvl + 1}</span>
        </div>
        <div className="h-2.5 border border-border bg-muted overflow-hidden rounded-sm">
          <div className="h-full bg-primary transition-[width] duration-500" style={{ width: pct + "%" }} />
        </div>
      </div>
      <div className="mt-2 text-[10px] font-mono opacity-60">
        {open} open · {done} done · {habits.length} habits
      </div>
    </RetroWindow>
  );
}
