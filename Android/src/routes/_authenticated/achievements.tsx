import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useBitSys, levelFromXp, rankFromXp, xpForLevel } from "@/lib/bitsys";

export const Route = createFileRoute("/_authenticated/achievements")({
  component: AchievementsPage,
  head: () => ({ meta: [{ title: "Achievements — BitOS" }] }),
});

function AchievementsPage() {
  const defs = useBitSys((s) => s.defs);
  const achievements = useBitSys((s) => s.achievements);
  const xp = useBitSys((s) => s.xp);
  const coins = useBitSys((s) => s.coins);

  const lvl = levelFromXp(xp);
  const nextXp = xpForLevel(lvl + 1);
  const rank = rankFromXp(xp);

  const total = defs.length;
  const got = Object.values(achievements).filter((a) => a.unlocked).length;

  return (
    <PageShell title="achievements.sys" subtitle={`rank ${rank.name} · lvl ${lvl} · ${xp}/${nextXp} XP · ${coins} ¢ · ${got}/${total} unlocked`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {defs.map((d) => {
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
      </div>
    </PageShell>
  );
}
