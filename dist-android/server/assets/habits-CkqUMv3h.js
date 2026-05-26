import { jsx, jsxs } from "react/jsx-runtime";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { H as HabitsWidget } from "./HabitsWidget-ckclyjXO.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { a as useBitStore, h as habitStreak, t as toISODate } from "./router-COnDTqWZ.js";
import "lucide-react";
import "react";
import "framer-motion";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
const WEEKS = 18;
function Heatmap() {
  const habits = useBitStore((s) => s.habits);
  const today = /* @__PURE__ */ new Date();
  const cells = [];
  const totalDays = WEEKS * 7;
  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const date = toISODate(d);
    const done = habits.filter((h) => h.history[date]).length;
    cells.push({
      date,
      ratio: habits.length === 0 ? 0 : done / habits.length
    });
  }
  if (habits.length === 0) {
    return /* @__PURE__ */ jsx("div", { className: "py-8 text-center font-mono text-xs opacity-60", children: "// create your first habit to start the heatmap" });
  }
  return /* @__PURE__ */ jsx("div", { className: "grid grid-rows-7 grid-flow-col gap-1", children: cells.map((c, i) => {
    const op = c.ratio === 0 ? 0.1 : 0.2 + c.ratio * 0.8;
    return /* @__PURE__ */ jsx("div", { title: `${c.date} — ${Math.round(c.ratio * 100)}%`, className: "h-3 w-3 rounded-sm", style: {
      background: `color-mix(in oklab, var(--color-primary) ${op * 100}%, var(--color-muted))`
    } }, i);
  }) });
}
function Habits() {
  const habits = useBitStore((s) => s.habits);
  const topStreak = habits.reduce((m, h) => Math.max(m, habitStreak(h)), 0);
  return /* @__PURE__ */ jsx(PageShell, { title: "habits", subtitle: `small loops, big lives · top streak ${topStreak}d`, children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-3", children: [
    /* @__PURE__ */ jsx(HabitsWidget, {}),
    /* @__PURE__ */ jsx("div", { className: "lg:col-span-2", children: /* @__PURE__ */ jsxs(RetroWindow, { title: "streak.map", subtitle: `last ${WEEKS} weeks`, children: [
      /* @__PURE__ */ jsx(Heatmap, {}),
      /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-center gap-2 text-[10px] font-mono opacity-70", children: [
        /* @__PURE__ */ jsx("span", { children: "less" }),
        [0.1, 0.35, 0.65, 1].map((o) => /* @__PURE__ */ jsx("span", { className: "h-2.5 w-2.5 rounded-sm", style: {
          background: `color-mix(in oklab, var(--color-primary) ${o * 100}%, var(--color-muted))`
        } }, o)),
        /* @__PURE__ */ jsx("span", { children: "more" })
      ] })
    ] }) })
  ] }) });
}
export {
  Habits as component
};
