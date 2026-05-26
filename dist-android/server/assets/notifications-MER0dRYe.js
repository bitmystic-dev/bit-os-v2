import { Capacitor } from "@capacitor/core";
const isNative = () => Capacitor.isNativePlatform();
async function ensurePermission() {
  if (typeof window === "undefined") return false;
  if (isNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const status = await LocalNotifications.checkPermissions();
      if (status.display === "granted") return true;
      const req = await LocalNotifications.requestPermissions();
      return req.display === "granted";
    } catch {
      return false;
    }
  }
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const res = await Notification.requestPermission();
  return res === "granted";
}
function hashId(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h << 5) + h + s.charCodeAt(i) | 0;
  return Math.abs(h) % 2e9;
}
async function schedule(n) {
  if (typeof window === "undefined") return;
  const ok = await ensurePermission();
  if (!ok) return;
  if (isNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const soundName = n.sound && n.sound.startsWith("tone-") ? `${n.sound.replace(/-/g, "_")}.wav` : void 0;
      await LocalNotifications.schedule({
        notifications: [{
          id: n.id,
          title: n.title,
          body: n.body,
          schedule: { at: n.at, allowWhileIdle: true },
          smallIcon: "ic_stat_icon_config_sample",
          sound: n.sound === "silent" ? void 0 : soundName
        }]
      });
    } catch (e) {
      console.warn("[notif] schedule failed", e);
    }
    return;
  }
  const delay = n.at.getTime() - Date.now();
  if (delay <= 0) return;
  setTimeout(() => {
    try {
      new Notification(n.title, { body: n.body });
    } catch {
    }
  }, delay);
}
async function cancel(id) {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
  }
}
async function cancelAll() {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((p) => ({ id: p.id })) });
    }
  } catch {
  }
}
export {
  cancel as a,
  cancelAll as c,
  ensurePermission as e,
  hashId as h,
  schedule as s
};
