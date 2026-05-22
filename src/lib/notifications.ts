/**
 * BitOS local notifications — Capacitor-backed scheduler.
 * Falls back to Web Notifications API in the browser.
 */
import { Capacitor } from "@capacitor/core";

const isNative = () => Capacitor.isNativePlatform();

export type BitNotification = {
  id: number;
  title: string;
  body: string;
  at: Date;
};

export async function ensurePermission(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (isNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const status = await LocalNotifications.checkPermissions();
      if (status.display === "granted") return true;
      const req = await LocalNotifications.requestPermissions();
      return req.display === "granted";
    } catch { return false; }
  }
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const res = await Notification.requestPermission();
  return res === "granted";
}

/** Hash a string into a 32-bit positive int — stable notification ids. */
export function hashId(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 2_000_000_000;
}

export async function schedule(n: BitNotification) {
  if (typeof window === "undefined") return;
  const ok = await ensurePermission();
  if (!ok) return;
  if (isNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      await LocalNotifications.schedule({
        notifications: [{
          id: n.id,
          title: n.title,
          body: n.body,
          schedule: { at: n.at, allowWhileIdle: true },
          smallIcon: "ic_stat_icon_config_sample",
        }],
      });
    } catch (e) { console.warn("[notif] schedule failed", e); }
    return;
  }
  // Web fallback — timeout-based, lost on reload (best effort).
  const delay = n.at.getTime() - Date.now();
  if (delay <= 0) return;
  setTimeout(() => { try { new Notification(n.title, { body: n.body }); } catch {} }, delay);
}

export async function cancel(id: number) {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {}
}

export async function cancelAll() {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((p) => ({ id: p.id })) });
    }
  } catch {}
}
