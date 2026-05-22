/**
 * Auto-schedules local notifications for upcoming planner events
 * and tasks with a dueDate. Re-syncs whenever the store changes.
 */
import { useEffect } from "react";
import { useBitStore } from "@/lib/store";
import { cancelAll, hashId, schedule, ensurePermission } from "@/lib/notifications";

export function NotificationSync() {
  const events = useBitStore((s) => s.events);
  const tasks = useBitStore((s) => s.tasks);
  const loaded = useBitStore((s) => s.loaded);

  useEffect(() => {
    if (!loaded || typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      const ok = await ensurePermission();
      if (!ok || cancelled) return;
      await cancelAll();
      const now = Date.now();
      for (const e of events) {
        const t = e.time ? `${e.date}T${e.time}` : `${e.date}T09:00`;
        const at = new Date(t);
        if (isNaN(at.getTime()) || at.getTime() <= now) continue;
        await schedule({
          id: hashId("event:" + e.id),
          title: `BitOS · ${e.tag || "event"}`,
          body: e.title,
          at,
        });
      }
      for (const t of tasks) {
        if (!t.dueDate || t.status === "done") continue;
        const at = new Date(`${t.dueDate}T09:00`);
        if (isNaN(at.getTime()) || at.getTime() <= now) continue;
        await schedule({
          id: hashId("task:" + t.id),
          title: "BitOS · task due",
          body: t.title,
          at,
        });
      }
    })();
    return () => { cancelled = true; };
  }, [events, tasks, loaded]);

  return null;
}
