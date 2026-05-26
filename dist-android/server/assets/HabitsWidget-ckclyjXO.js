import { jsxs, jsx } from "react/jsx-runtime";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { Flame, X, Plus } from "lucide-react";
import { useState } from "react";
import { a as useBitStore, t as toISODate, c as habitWeek, h as habitStreak } from "./router-COnDTqWZ.js";
function HabitsWidget() {
  const habits = useBitStore((s) => s.habits);
  const addHabit = useBitStore((s) => s.addHabit);
  const deleteHabit = useBitStore((s) => s.deleteHabit);
  const toggleHabitDay = useBitStore((s) => s.toggleHabitDay);
  const [name, setName] = useState("");
  const today = toISODate();
  const add = () => {
    if (!name.trim()) return;
    addHabit(name.trim());
    setName("");
  };
  return /* @__PURE__ */ jsxs(RetroWindow, { title: "habits.run", subtitle: habits.length ? "weekly streak" : "no habits yet", children: [
    habits.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "py-4 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "font-mono text-xs opacity-60 mb-2", children: "// build a loop" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm opacity-80 mb-3", children: "Add a habit you want to repeat daily." })
    ] }) : /* @__PURE__ */ jsx("ul", { className: "space-y-3", children: habits.map((h) => {
      const week = habitWeek(h);
      const streak = habitStreak(h);
      return /* @__PURE__ */ jsxs("li", { className: "group", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-sm mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "truncate", children: h.name }),
          /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs flex items-center gap-1 text-accent", children: [
              /* @__PURE__ */ jsx(Flame, { className: "h-3 w-3" }),
              " ",
              streak,
              "d"
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => deleteHabit(h.id),
                className: "opacity-0 group-hover:opacity-60 hover:!opacity-100",
                title: "Remove habit",
                children: /* @__PURE__ */ jsx(X, { className: "h-3 w-3" })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1", children: week.map((done, i) => {
          const isToday = i === 6;
          return /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => isToday && toggleHabitDay(h.id, today),
              disabled: !isToday,
              className: `h-6 rounded-sm border border-border transition ${isToday ? "cursor-pointer hover:ring-1 hover:ring-primary" : "cursor-default"}`,
              style: { background: done ? "var(--color-primary)" : "var(--color-muted)" },
              title: isToday ? done ? "Unmark today" : "Mark today done" : ""
            },
            i
          );
        }) })
      ] }, h.id);
    }) }),
    /* @__PURE__ */ jsxs("div", { className: "mt-3 flex gap-2", children: [
      /* @__PURE__ */ jsx(
        "input",
        {
          value: name,
          onChange: (e) => setName(e.target.value),
          onKeyDown: (e) => e.key === "Enter" && add(),
          placeholder: "new habit…",
          className: "flex-1 text-sm bg-input border border-border rounded-md px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-ring"
        }
      ),
      /* @__PURE__ */ jsx("button", { onClick: add, className: "bitos-btn", children: /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4" }) })
    ] })
  ] });
}
export {
  HabitsWidget as H
};
