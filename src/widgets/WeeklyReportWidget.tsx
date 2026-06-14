/**
 * WeeklyReportWidget — dashboard-only summary of the last 7 days.
 * - XP gained this week (sum of habitRewards + taskRewards with ts in window)
 * - Tasks completed (completedAt within last 7d)
 * - Habit completions (history entries within last 7d)
 * - Best streak across all habits
 * - Productivity score = clamp(round((tasks*2 + habits*3 + streak) / 0.6))
 */
import { RetroWindow } from "@/components/RetroWindow";
import { CalendarRange, Flame, CheckSquare, Activity, Trophy } from "lucide-react";
import { useBitStore, habitStreak, toISODate } from "@/lib/store";
import { useBitSys } from "@/lib/bitsys";

function lastNDates(n: number) {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(toISODate(d));
  }
  return out;
}

export function WeeklyReportWidget() {
  const tasks = useBitStore((s) => s.tasks);
  const habits = useBitStore((s) => s.habits);
  const habitRewards = useBitSys((s) => s.habitRewards);
  const taskRewards = useBitSys((s) => s.taskRewards);

  const week = lastNDates(7);
  const weekSet = new Set(week);
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;

  let xpWeek = 0;
  for (const days of Object.values(habitRewards ?? {})) {
    for (const [date, g] of Object.entries(days ?? {})) {
      if (weekSet.has(date)) xpWeek += g.xp;
    }
  }
  // taskRewards has no per-day, use completedAt window from tasks
  const tasksDone = tasks.filter((t) => t.completedAt && t.completedAt >= cutoff).length;
  for (const t of tasks) {
    if (t.completedAt && t.completedAt >= cutoff) {
      const g = taskRewards?.[t.id];
      if (g) xpWeek += g.xp;
    }
  }

  let habitsDone = 0;
  for (const h of habits) {
    const hist = h.history ?? {};
    for (const d of week) if (hist[d]) habitsDone++;
  }
  const bestStreak = habits.reduce((m, h) => Math.max(m, habitStreak(h)), 0);
  const score = Math.min(100, Math.round((tasksDone * 2 + habitsDone * 3 + bestStreak) / 0.6));

  const cells = [
    { I: Trophy,      label: "XP /WEEK",  v: xpWeek },
    { I: CheckSquare, label: "TASKS",     v: tasksDone },
    { I: Activity,    label: "HABITS",    v: habitsDone },
    { I: Flame,       label: "STREAK",    v: `${bestStreak}d` },
  ];

  return (
    <RetroWindow title="report.week" subtitle={`last 7d · score ${score}`} icon={<CalendarRange className="h-3.5 w-3.5" />}>
      <div className="grid grid-cols-2 gap-2">
        {cells.map((c) => {
          const I = c.I;
          return (
            <div key={c.label} className="rounded-md border border-border p-2.5 bg-secondary/40">
              <div className="flex items-center justify-between text-[10px] font-mono opacity-70">
                <span>{c.label}</span>
                <I className="h-3.5 w-3.5" />
              </div>
              <div className="mt-0.5 font-display text-2xl text-primary">{c.v}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <div className="flex justify-between text-[10px] font-mono opacity-70 mb-1">
          <span>productivity</span>
          <span>{score}/100</span>
        </div>
        <div className="h-2.5 border border-border bg-muted overflow-hidden rounded-sm">
          <div className="h-full bg-primary transition-[width] duration-500" style={{ width: score + "%" }} />
        </div>
      </div>
    </RetroWindow>
  );
}
