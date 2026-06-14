/**
 * XpFloater — global lightweight overlay that listens to "bitos:xp-gain" and
 * "bitos:level-up" events and shows floating "+XP / +coins / LEVEL UP" bubbles.
 * Mounted once in AppLayout. Pure DOM/CSS animation, no layout impact.
 */
import { useEffect, useState } from "react";

type Bubble = { id: number; xp?: number; coins?: number; level?: number };
let nextId = 1;

export function XpFloater() {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);

  useEffect(() => {
    const onGain = (e: Event) => {
      const d = (e as CustomEvent).detail ?? {};
      const b: Bubble = { id: nextId++, xp: d.xp, coins: d.coins };
      setBubbles((cur) => [...cur, b]);
      window.setTimeout(() => setBubbles((cur) => cur.filter((x) => x.id !== b.id)), 1400);
    };
    const onLevel = (e: Event) => {
      const d = (e as CustomEvent).detail ?? {};
      const b: Bubble = { id: nextId++, level: d.level };
      setBubbles((cur) => [...cur, b]);
      window.setTimeout(() => setBubbles((cur) => cur.filter((x) => x.id !== b.id)), 2000);
    };
    window.addEventListener("bitos:xp-gain", onGain);
    window.addEventListener("bitos:level-up", onLevel);
    return () => {
      window.removeEventListener("bitos:xp-gain", onGain);
      window.removeEventListener("bitos:level-up", onLevel);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 sm:bottom-12 z-[400] flex flex-col items-center gap-1">
      {bubbles.map((b) => (
        <div
          key={b.id}
          className={
            b.level
              ? "xp-bubble font-display text-2xl px-3 py-1 rounded-md border border-primary bg-window/90 text-primary"
              : "xp-bubble font-mono text-sm px-2.5 py-1 rounded-md border border-border bg-window/90"
          }
          style={{ boxShadow: "var(--shadow-window)" }}
        >
          {b.level
            ? `⬆ LEVEL ${b.level}`
            : [b.xp ? `+${b.xp} XP` : null, b.coins ? `+${b.coins} ¢` : null].filter(Boolean).join("  ·  ")}
        </div>
      ))}
    </div>
  );
}
