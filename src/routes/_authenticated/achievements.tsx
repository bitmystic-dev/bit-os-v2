import { createFileRoute, redirect } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useBitSys, levelFromXp, rankFromXp, xpForLevel } from "@/lib/bitsys";

export const Route = createFileRoute("/_authenticated/achievements")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (!useBitSys.getState().discoveries.achievementsPage) {
      throw redirect({ to: "/" });
    }
  },
  component: AchievementsPage,
  head: () => ({ meta: [{ title: "Achievements — BitOS" }] }),
});

function AchievementsPage() {
  const defs = useBitSys((s) => s.defs);
  const achievements = useBitSys((s) => s.achievements);
  const xp = useBitSys((s) => s.xp);

  const lvl = levelFromXp(xp);
  const nextXp = xpForLevel(lvl + 1);
  const rank = rankFromXp(xp);

  const visible = defs.filter((d) => !d.hidden || achievements[d.id]?.unlocked);
  const hiddenLeft = defs.filter((d) => d.hidden && !achievements[d.id]?.unlocked).length;
  const total = defs.length;
  const got = Object.values(achievements).filter((a) => a.unlocked).length;

  return (
    <PageShell title="achievements.sys" subtitle={`rank ${rank.name} · lvl ${lvl} · ${xp}/${nextXp} XP · ${got}/${total} unlocked`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visible.map((d) => {
          const a = achievements[d.id];
          return (
            <RetroWindow key={d.id} title={d.title.toLowerCase()} subtitle={a?.unlocked ? "unlocked" : "locked"}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-display text-lg truncate">{d.title}</div>
                  <p className="text-xs opacity-80 mt-1">{d.desc}</p>
                  <div className="text-[10px] font-mono mt-2 opacity-60">+{d.xp} XP</div>
                </div>
                <div className={`shrink-0 text-2xl ${a?.unlocked ? "" : "opacity-30 grayscale"}`}>🏆</div>
              </div>
            </RetroWindow>
          );
        })}
        {hiddenLeft > 0 && (
          <RetroWindow title="???" subtitle="hidden">
            <p className="text-xs font-mono opacity-70">{hiddenLeft} hidden achievement{hiddenLeft === 1 ? "" : "s"} await discovery. try the terminal.</p>
          </RetroWindow>
        )}
      </div>
    </PageShell>
  );
}
