import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Plus, Bell, Trash2, Play } from "lucide-react";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { g as getFbDb, u as useAuth } from "./router-COnDTqWZ.js";
import { create } from "zustand";
import { deleteDoc, setDoc, onSnapshot, doc, collection } from "firebase/firestore";
import { a as cancel, h as hashId, e as ensurePermission, s as schedule } from "./notifications-MER0dRYe.js";
import "framer-motion";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "firebase/app";
import "firebase/auth";
import "@capacitor/core";
const BUNDLED_SOUNDS = [
  { id: "tone-chime", label: "Chime" },
  { id: "tone-blip", label: "Blip" },
  { id: "tone-arcade", label: "Arcade" },
  { id: "tone-bell", label: "Bell" },
  { id: "tone-digital", label: "Digital" },
  { id: "silent", label: "Silent" }
];
let unsub = null;
const col = (uid) => collection(getFbDb(), "users", uid, "reminders");
const docFor = (uid, id) => doc(getFbDb(), "users", uid, "reminders", id);
const useReminders = create((set, get) => ({
  userId: null,
  reminders: [],
  hydrate: (uid) => {
    if (unsub) {
      try {
        unsub();
      } catch {
      }
      unsub = null;
    }
    if (!uid || typeof window === "undefined") {
      set({ userId: null, reminders: [] });
      return;
    }
    set({ userId: uid });
    unsub = onSnapshot(col(uid), (snap) => {
      const list = snap.docs.map((d) => d.data()).filter((r) => r && r.id).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
      set({ reminders: list });
      void syncAll(list);
    });
  },
  upsert: (r) => {
    const uid = get().userId;
    set((s) => ({
      reminders: s.reminders.some((x) => x.id === r.id) ? s.reminders.map((x) => x.id === r.id ? r : x) : [...s.reminders, r]
    }));
    if (uid) setDoc(docFor(uid, r.id), r).catch((e) => console.error("[reminder save]", e));
    void scheduleOne(r);
  },
  remove: (id) => {
    const uid = get().userId;
    set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) }));
    if (uid) deleteDoc(docFor(uid, id)).catch(() => {
    });
    void cancel(hashId("reminder:" + id));
  },
  toggle: (id) => {
    const r = get().reminders.find((x) => x.id === id);
    if (!r) return;
    get().upsert({ ...r, enabled: !r.enabled });
  }
}));
function nextFire(r, from = /* @__PURE__ */ new Date()) {
  if (!r.enabled) return null;
  const base = /* @__PURE__ */ new Date(`${r.date}T${r.time || "09:00"}`);
  if (isNaN(base.getTime())) return null;
  if (r.repeat === "none") return base.getTime() > from.getTime() ? base : null;
  const d = new Date(base);
  let safety = 0;
  while (d.getTime() <= from.getTime() && safety++ < 4e3) {
    if (r.repeat === "daily") d.setDate(d.getDate() + 1);
    else if (r.repeat === "weekly") d.setDate(d.getDate() + 7);
    else if (r.repeat === "monthly") d.setMonth(d.getMonth() + 1);
    else if (r.repeat === "weekdays") {
      do {
        d.setDate(d.getDate() + 1);
      } while (d.getDay() === 0 || d.getDay() === 6);
    }
  }
  return d;
}
async function scheduleOne(r) {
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
    sound: r.sound
  });
}
async function syncAll(list) {
  for (const r of list) await scheduleOne(r);
}
let audioCtx = null;
function ctx() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}
function tone(freqs, dur = 0.6) {
  const ac = ctx();
  if (!ac) return;
  const start = ac.currentTime;
  freqs.forEach((f, i) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = i % 2 ? "triangle" : "sine";
    o.frequency.value = f;
    o.connect(g);
    g.connect(ac.destination);
    const t = start + i * (dur / freqs.length);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur / freqs.length);
    o.start(t);
    o.stop(t + dur / freqs.length + 0.05);
  });
}
function playSound(id) {
  if (!id || id === "silent") return;
  if (id.startsWith("custom:")) {
    try {
      new Audio(id.slice(7)).play().catch(() => {
      });
    } catch {
    }
    return;
  }
  switch (id) {
    case "tone-chime":
      tone([880, 1175, 1568], 0.9);
      break;
    case "tone-blip":
      tone([1200, 1600], 0.25);
      break;
    case "tone-arcade":
      tone([523, 659, 784, 1047], 0.5);
      break;
    case "tone-bell":
      tone([1568, 1318, 1568, 1976], 1.2);
      break;
    case "tone-digital":
      tone([2e3, 1500, 2e3, 1500], 0.4);
      break;
    default:
      tone([880], 0.3);
  }
}
const REPEATS = [{
  id: "none",
  label: "Once"
}, {
  id: "daily",
  label: "Daily"
}, {
  id: "weekdays",
  label: "Weekdays"
}, {
  id: "weekly",
  label: "Weekly"
}, {
  id: "monthly",
  label: "Monthly"
}];
function Reminders() {
  const {
    user
  } = useAuth();
  const reminders = useReminders((s) => s.reminders);
  const hydrate = useReminders((s) => s.hydrate);
  const upsert = useReminders((s) => s.upsert);
  const remove = useReminders((s) => s.remove);
  const toggle = useReminders((s) => s.toggle);
  const [editing, setEditing] = useState(null);
  useEffect(() => {
    hydrate(user?.id ?? null);
  }, [user?.id, hydrate]);
  const blank = () => ({
    id: crypto.randomUUID(),
    title: "",
    note: "",
    date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    time: "09:00",
    repeat: "none",
    sound: "tone-chime",
    enabled: true,
    createdAt: Date.now()
  });
  return /* @__PURE__ */ jsx(PageShell, { title: "reminders", subtitle: "alarms · scheduled · synced", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-3", children: [
    /* @__PURE__ */ jsxs(RetroWindow, { title: "reminders.list", className: "lg:col-span-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-center mb-3", children: [
        /* @__PURE__ */ jsxs("button", { className: "bitos-btn !bg-primary !text-primary-foreground", onClick: async () => {
          await ensurePermission();
          setEditing(blank());
        }, children: [
          /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4" }),
          " New Reminder"
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "text-xs opacity-60 font-mono", children: [
          reminders.length,
          " total"
        ] })
      ] }),
      reminders.length === 0 ? /* @__PURE__ */ jsx("div", { className: "py-12 text-center font-mono text-xs opacity-60", children: "// no reminders yet" }) : /* @__PURE__ */ jsx("ul", { className: "space-y-2", children: reminders.map((r) => {
        const next = nextFire(r);
        return /* @__PURE__ */ jsxs("li", { className: `rounded-md border border-border p-3 flex items-center gap-3 ${r.enabled ? "" : "opacity-50"}`, children: [
          /* @__PURE__ */ jsx(Bell, { className: `h-5 w-5 shrink-0 ${r.enabled ? "text-primary" : ""}` }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsx("div", { className: "text-sm font-medium truncate", children: r.title || "Untitled" }),
            /* @__PURE__ */ jsxs("div", { className: "text-[11px] font-mono opacity-70 truncate", children: [
              r.date,
              " · ",
              r.time,
              " · ",
              r.repeat,
              next && r.enabled && ` · next ${next.toLocaleString()}`
            ] })
          ] }),
          /* @__PURE__ */ jsx("button", { className: "bitos-btn !p-2", onClick: () => toggle(r.id), title: "Toggle", children: /* @__PURE__ */ jsx("span", { className: `block h-2 w-2 rounded-full ${r.enabled ? "bg-primary" : "bg-muted-foreground"}` }) }),
          /* @__PURE__ */ jsx("button", { className: "bitos-btn !p-2", onClick: () => setEditing(r), children: "Edit" }),
          /* @__PURE__ */ jsx("button", { className: "bitos-btn !p-2", onClick: () => remove(r.id), children: /* @__PURE__ */ jsx(Trash2, { className: "h-4 w-4" }) })
        ] }, r.id);
      }) })
    ] }),
    /* @__PURE__ */ jsx(RetroWindow, { title: editing ? "reminder.edit" : "reminder.info", children: editing ? /* @__PURE__ */ jsx(Editor, { value: editing, onSave: (r) => {
      upsert(r);
      setEditing(null);
    }, onCancel: () => setEditing(null) }, editing.id) : /* @__PURE__ */ jsxs("div", { className: "text-sm space-y-2 font-mono opacity-80", children: [
      /* @__PURE__ */ jsx("p", { children: 'Tap "New Reminder" to schedule an alarm.' }),
      /* @__PURE__ */ jsx("p", { children: "On Android, reminders fire as system notifications even when the app is closed." }),
      /* @__PURE__ */ jsx("p", { className: "text-xs opacity-60", children: "Repeat options: once, daily, weekdays, weekly, monthly." })
    ] }) })
  ] }) });
}
function Editor({
  value,
  onSave,
  onCancel
}) {
  const [r, setR] = useState(value);
  const upd = (p) => setR((x) => ({
    ...x,
    ...p
  }));
  const onPickCustom = (file) => {
    const reader = new FileReader();
    reader.onload = () => upd({
      sound: "custom:" + reader.result
    });
    reader.readAsDataURL(file);
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3 text-sm", children: [
    /* @__PURE__ */ jsxs("label", { className: "block", children: [
      /* @__PURE__ */ jsx("div", { className: "text-xs opacity-70 mb-1", children: "Title" }),
      /* @__PURE__ */ jsx("input", { className: "w-full rounded-md border border-border bg-input px-2 py-1.5", value: r.title, onChange: (e) => upd({
        title: e.target.value
      }), placeholder: "Drink water" })
    ] }),
    /* @__PURE__ */ jsxs("label", { className: "block", children: [
      /* @__PURE__ */ jsx("div", { className: "text-xs opacity-70 mb-1", children: "Note" }),
      /* @__PURE__ */ jsx("input", { className: "w-full rounded-md border border-border bg-input px-2 py-1.5", value: r.note, onChange: (e) => upd({
        note: e.target.value
      }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
      /* @__PURE__ */ jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsx("div", { className: "text-xs opacity-70 mb-1", children: "Date" }),
        /* @__PURE__ */ jsx("input", { type: "date", className: "w-full rounded-md border border-border bg-input px-2 py-1.5", value: r.date, onChange: (e) => upd({
          date: e.target.value
        }) })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsx("div", { className: "text-xs opacity-70 mb-1", children: "Time" }),
        /* @__PURE__ */ jsx("input", { type: "time", className: "w-full rounded-md border border-border bg-input px-2 py-1.5", value: r.time, onChange: (e) => upd({
          time: e.target.value
        }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("label", { className: "block", children: [
      /* @__PURE__ */ jsx("div", { className: "text-xs opacity-70 mb-1", children: "Repeat" }),
      /* @__PURE__ */ jsx("select", { className: "w-full rounded-md border border-border bg-input px-2 py-1.5", value: r.repeat, onChange: (e) => upd({
        repeat: e.target.value
      }), children: REPEATS.map((x) => /* @__PURE__ */ jsx("option", { value: x.id, children: x.label }, x.id)) })
    ] }),
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("div", { className: "text-xs opacity-70 mb-1", children: "Sound" }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-1", children: [
        BUNDLED_SOUNDS.map((s) => /* @__PURE__ */ jsx("button", { type: "button", onClick: () => upd({
          sound: s.id
        }), className: `bitos-btn !text-xs ${r.sound === s.id ? "!bg-primary !text-primary-foreground" : ""}`, children: s.label }, s.id)),
        /* @__PURE__ */ jsx("button", { type: "button", className: "bitos-btn !text-xs !p-2", onClick: () => playSound(r.sound), title: "Preview", children: /* @__PURE__ */ jsx(Play, { className: "h-3 w-3" }) })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "mt-2 block", children: [
        /* @__PURE__ */ jsx("div", { className: "text-[10px] opacity-60 font-mono", children: "Or pick from device:" }),
        /* @__PURE__ */ jsx("input", { type: "file", accept: "audio/*", className: "text-xs mt-1", onChange: (e) => e.target.files?.[0] && onPickCustom(e.target.files[0]) }),
        r.sound.startsWith("custom:") && /* @__PURE__ */ jsx("div", { className: "text-[10px] mt-1 text-primary", children: "✓ Custom sound loaded" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsx("input", { type: "checkbox", checked: r.enabled, onChange: (e) => upd({
        enabled: e.target.checked
      }) }),
      /* @__PURE__ */ jsx("span", { className: "text-sm", children: "Enabled" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-2 pt-2", children: [
      /* @__PURE__ */ jsx("button", { className: "bitos-btn !bg-primary !text-primary-foreground flex-1", disabled: !r.title.trim(), onClick: () => onSave(r), children: "Save" }),
      /* @__PURE__ */ jsx("button", { className: "bitos-btn", onClick: onCancel, children: "Cancel" })
    ] })
  ] });
}
export {
  Reminders as component
};
