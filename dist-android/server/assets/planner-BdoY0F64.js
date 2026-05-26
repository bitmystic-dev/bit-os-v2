import { jsxs, jsx } from "react/jsx-runtime";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { S as ScheduleWidget, T as TasksWidget } from "./ScheduleWidget-Cb7kJBrb.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { useState, useEffect } from "react";
import { X, Plus } from "lucide-react";
import { a as useBitStore, t as toISODate } from "./router-COnDTqWZ.js";
import "framer-motion";
import "@tanstack/react-router";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function getWeekStart(d = /* @__PURE__ */ new Date()) {
  const x = new Date(d);
  const dow = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - dow);
  x.setHours(0, 0, 0, 0);
  return x;
}
function Planner() {
  const events = useBitStore((s) => s.events);
  const addEvent = useBitStore((s) => s.addEvent);
  const deleteEvent = useBitStore((s) => s.deleteEvent);
  const [draft, setDraft] = useState(null);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [tag, setTag] = useState("");
  const weekStart = getWeekStart();
  const days = WEEK.map((label, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return {
      label,
      date: toISODate(d),
      num: d.getDate()
    };
  });
  const submit = () => {
    if (!draft || !title.trim()) return;
    addEvent({
      title: title.trim(),
      date: draft.date,
      time: time || void 0,
      tag: tag.trim().toUpperCase() || void 0
    });
    setTitle("");
    setTime("");
    setTag("");
    setDraft(null);
  };
  return /* @__PURE__ */ jsxs(PageShell, { title: "planner", subtitle: "time is a canvas", children: [
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-3", children: [
      /* @__PURE__ */ jsx("div", { className: "lg:col-span-2", children: /* @__PURE__ */ jsx(RetroWindow, { title: "week.view", subtitle: "click any day to add an event", children: /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-2", children: days.map((d) => {
        const dayEvents = events.filter((e) => e.date === d.date);
        const isToday = d.date === toISODate();
        return /* @__PURE__ */ jsxs("button", { onClick: () => setDraft({
          date: d.date
        }), className: `text-left rounded-md border p-2 min-h-32 hover:border-primary transition ${isToday ? "border-primary bg-primary/5" : "border-border bg-secondary/40"}`, children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between", children: [
            /* @__PURE__ */ jsx("span", { className: "font-display text-base", children: d.label }),
            /* @__PURE__ */ jsx("span", { className: `font-mono text-[10px] ${isToday ? "text-primary" : "opacity-60"}`, children: d.num })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "mt-2 space-y-1", children: [
            dayEvents.length === 0 && /* @__PURE__ */ jsx("div", { className: "text-[10px] font-mono opacity-30", children: "+ add" }),
            dayEvents.map((e) => /* @__PURE__ */ jsxs("div", { className: "group flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-primary text-primary-foreground", children: [
              e.time && /* @__PURE__ */ jsx("span", { className: "opacity-70 font-mono", children: e.time }),
              /* @__PURE__ */ jsx("span", { className: "truncate flex-1", children: e.title }),
              /* @__PURE__ */ jsx("span", { role: "button", onClick: (ev) => {
                ev.stopPropagation();
                deleteEvent(e.id);
              }, className: "opacity-0 group-hover:opacity-80", children: /* @__PURE__ */ jsx(X, { className: "h-3 w-3" }) })
            ] }, e.id))
          ] })
        ] }, d.date);
      }) }) }) }),
      /* @__PURE__ */ jsx(ScheduleWidget, {}),
      /* @__PURE__ */ jsx("div", { className: "lg:col-span-2", children: /* @__PURE__ */ jsx(TasksWidget, {}) }),
      /* @__PURE__ */ jsx(FocusTimer, {})
    ] }),
    draft && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-background/70 backdrop-blur-sm grid place-items-center p-4", onClick: () => setDraft(null), children: /* @__PURE__ */ jsxs("div", { className: "bitos-window w-full max-w-md", onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar", children: [
        /* @__PURE__ */ jsxs("span", { className: "text-sm", children: [
          "new.event — ",
          draft.date
        ] }),
        /* @__PURE__ */ jsx("button", { onClick: () => setDraft(null), children: /* @__PURE__ */ jsx(X, { className: "h-3.5 w-3.5" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-2", children: [
        /* @__PURE__ */ jsx("input", { autoFocus: true, value: title, onChange: (e) => setTitle(e.target.value), onKeyDown: (e) => e.key === "Enter" && submit(), placeholder: "event title…", className: "w-full bg-input border border-border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx("input", { type: "time", value: time, onChange: (e) => setTime(e.target.value), className: "flex-1 bg-input border border-border rounded-md px-3 py-2 text-sm outline-none font-mono" }),
          /* @__PURE__ */ jsx("input", { value: tag, onChange: (e) => setTag(e.target.value), placeholder: "tag (work, body…)", className: "flex-1 bg-input border border-border rounded-md px-3 py-2 text-sm outline-none uppercase font-mono" })
        ] }),
        /* @__PURE__ */ jsxs("button", { onClick: submit, className: "w-full bitos-btn justify-center !bg-primary !text-primary-foreground !py-2", children: [
          /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4" }),
          " add event"
        ] })
      ] })
    ] }) })
  ] });
}
function FocusTimer() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useTick(running, () => setSeconds((s) => s > 0 ? s - 1 : 0));
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return /* @__PURE__ */ jsx(RetroWindow, { title: "focus.timer", children: /* @__PURE__ */ jsxs("div", { className: "text-center py-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "font-display text-6xl text-primary tabular-nums", children: [
      mm,
      ":",
      ss
    ] }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-xs font-mono opacity-70", children: "pomodoro · 25 min" }),
    /* @__PURE__ */ jsxs("div", { className: "mt-3 flex justify-center gap-2", children: [
      /* @__PURE__ */ jsx("button", { onClick: () => setRunning((r) => !r), className: "bitos-btn", children: running ? "pause" : "start" }),
      /* @__PURE__ */ jsx("button", { onClick: () => {
        setRunning(false);
        setSeconds(25 * 60);
      }, className: "bitos-btn", children: "reset" })
    ] })
  ] }) });
}
function useTick(active, cb) {
  useEffect(() => {
    if (!active) return;
    const id = setInterval(cb, 1e3);
    return () => clearInterval(id);
  }, [active, cb]);
}
export {
  Planner as component
};
