/**
 * BitOS Reminders — Firestore-synced, locally-scheduled alarms.
 * Lives under users/{uid}/reminders/{id}. Pure data layer; UI in /reminders.
 */
import { create } from "zustand";
import {
  collection, deleteDoc, doc, onSnapshot, setDoc, type Unsubscribe,
} from "firebase/firestore";
import { getFbDb } from "./firebase";
import { schedule, cancel, hashId, ensurePermission } from "./notifications";

export type RepeatMode = "none" | "daily" | "weekdays" | "weekly" | "monthly";

export type Reminder = {
  id: string;
  title: string;
  note?: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  /** HH:MM 24h */
  time: string;
  repeat: RepeatMode;
  /** Sound id: "tone-*" for bundled, "custom:<dataURL>" for user-picked, "silent" */
  sound: string;
  enabled: boolean;
  createdAt: number;
};

export const BUNDLED_SOUNDS = [
  { id: "tone-chime",   label: "Chime"   },
  { id: "tone-blip",    label: "Blip"    },
  { id: "tone-arcade",  label: "Arcade"  },
  { id: "tone-bell",    label: "Bell"    },
  { id: "tone-digital", label: "Digital" },
  { id: "silent",       label: "Silent"  },
];

type S = {
  userId: string | null;
  reminders: Reminder[];
  hydrate: (uid: string | null) => void;
  upsert: (r: Reminder) => void;
  remove: (id: string) => void;
  toggle: (id: string) => void;
};

let unsub: Unsubscribe | null = null;
const col = (uid: string) => collection(getFbDb(), "users", uid, "reminders");
const docFor = (uid: string, id: string) => doc(getFbDb(), "users", uid, "reminders", id);

export const useReminders = create<S>((set, get) => ({
  userId: null,
  reminders: [],
  hydrate: (uid) => {
    if (unsub) { try { unsub(); } catch {} unsub = null; }
    if (!uid || typeof window === "undefined") { set({ userId: null, reminders: [] }); return; }
    set({ userId: uid });
    unsub = onSnapshot(col(uid), (snap) => {
      const list = snap.docs
        .map((d) => d.data() as Reminder)
        .filter((r) => r && r.id)
        .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
      set({ reminders: list });
      void syncAll(list);
    });
  },
  upsert: (r) => {
    const uid = get().userId;
    set((s) => ({
      reminders: s.reminders.some((x) => x.id === r.id)
        ? s.reminders.map((x) => (x.id === r.id ? r : x))
        : [...s.reminders, r],
    }));
    if (uid) setDoc(docFor(uid, r.id), r).catch((e) => console.error("[reminder save]", e));
    void scheduleOne(r);
  },
  remove: (id) => {
    const uid = get().userId;
    set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) }));
    if (uid) deleteDoc(docFor(uid, id)).catch(() => {});
    void cancel(hashId("reminder:" + id));
  },
  toggle: (id) => {
    const r = get().reminders.find((x) => x.id === id);
    if (!r) return;
    get().upsert({ ...r, enabled: !r.enabled });
  },
}));

/** Compute the next firing Date for a reminder (>= now). */
export function nextFire(r: Reminder, from: Date = new Date()): Date | null {
  if (!r.enabled) return null;
  const base = new Date(`${r.date}T${r.time || "09:00"}`);
  if (isNaN(base.getTime())) return null;
  if (r.repeat === "none") return base.getTime() > from.getTime() ? base : null;
  const d = new Date(base);
  // bump until > from
  let safety = 0;
  while (d.getTime() <= from.getTime() && safety++ < 4000) {
    if (r.repeat === "daily") d.setDate(d.getDate() + 1);
    else if (r.repeat === "weekly") d.setDate(d.getDate() + 7);
    else if (r.repeat === "monthly") d.setMonth(d.getMonth() + 1);
    else if (r.repeat === "weekdays") {
      do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6);
    }
  }
  return d;
}

async function scheduleOne(r: Reminder) {
  if (typeof window === "undefined") return;
  const id = hashId("reminder:" + r.id);
  await cancel(id);
  const at = nextFire(r);
  if (!at) return;
  await ensurePermission();
  await schedule({
    id,
    title: `⏰ ${r.title}`,
    body: r.note || "BitOS reminder",
    at,
    sound: r.sound,
  });
}

async function syncAll(list: Reminder[]) {
  for (const r of list) await scheduleOne(r);
}

/* ---------- Sound playback (web fallback / in-app preview) ---------- */
let audioCtx: AudioContext | null = null;
function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor: any = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

function tone(freqs: number[], dur = 0.6) {
  const ac = ctx(); if (!ac) return;
  const start = ac.currentTime;
  freqs.forEach((f, i) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = i % 2 ? "triangle" : "sine";
    o.frequency.value = f;
    o.connect(g); g.connect(ac.destination);
    const t = start + i * (dur / freqs.length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / freqs.length);
    o.start(t); o.stop(t + dur / freqs.length + 0.05);
  });
}

export function playSound(id: string) {
  if (!id || id === "silent") return;
  if (id.startsWith("custom:")) {
    try { new Audio(id.slice(7)).play().catch(() => {}); } catch {}
    return;
  }
  switch (id) {
    case "tone-chime":   tone([880, 1175, 1568], 0.9); break;
    case "tone-blip":    tone([1200, 1600], 0.25); break;
    case "tone-arcade":  tone([523, 659, 784, 1047], 0.5); break;
    case "tone-bell":    tone([1568, 1318, 1568, 1976], 1.2); break;
    case "tone-digital": tone([2000, 1500, 2000, 1500], 0.4); break;
    default:             tone([880], 0.3);
  }
}
