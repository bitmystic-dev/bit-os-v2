import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useState, useRef, useEffect } from "react";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { Check, X, ChevronDown, Plus, CalendarDays } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { a as useBitStore, v as visibleTasks, P as PRIORITY_META, t as toISODate } from "./router-COnDTqWZ.js";
import { Link } from "@tanstack/react-router";
function TasksWidget({ readOnly = false }) {
  const tasks = useBitStore((s) => s.tasks);
  const addTask = useBitStore((s) => s.addTask);
  const toggleTask = useBitStore((s) => s.toggleTask);
  const deleteTask = useBitStore((s) => s.deleteTask);
  const [input, setInput] = useState("");
  const [priority, setPriority] = useState("medium");
  const [showPri, setShowPri] = useState(false);
  const priRef = useRef(null);
  useEffect(() => {
    const onClick = (e) => {
      if (priRef.current && !priRef.current.contains(e.target)) setShowPri(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  const all = visibleTasks(tasks);
  const open = all.filter((t) => t.status !== "done");
  const doneToday = all.filter((t) => t.status === "done");
  const visible = readOnly ? all.slice(0, 8) : [...open, ...doneToday];
  const add = () => {
    if (!input.trim()) return;
    addTask({ title: input.trim(), priority });
    setInput("");
  };
  return /* @__PURE__ */ jsxs(RetroWindow, { title: readOnly ? "today.todo" : "today.todo", subtitle: `${open.length} open · ${tasks.length} total`, children: [
    tasks.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "py-6 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "font-mono text-xs opacity-60 mb-2", children: "// no tasks yet" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm opacity-80", children: readOnly ? "Open the planner to create tasks." : "Type below to create your first task." }),
      readOnly && /* @__PURE__ */ jsx(Link, { to: "/planner", className: "bitos-btn inline-flex mt-3", children: "→ open planner" })
    ] }) : /* @__PURE__ */ jsx("ul", { className: "space-y-1.5", children: /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: visible.map((t) => {
      const pri = PRIORITY_META[t.priority];
      const done = t.status === "done";
      return /* @__PURE__ */ jsxs(
        motion.li,
        {
          layout: true,
          initial: { opacity: 0, x: -8 },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0, x: 8 },
          className: "group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-secondary/60",
          children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => toggleTask(t.id),
                className: `h-4 w-4 shrink-0 grid place-items-center border border-border rounded ${done ? "bg-primary text-primary-foreground" : ""}`,
                "aria-label": "Toggle",
                children: done && /* @__PURE__ */ jsx(Check, { className: "h-3 w-3" })
              }
            ),
            /* @__PURE__ */ jsx("span", { className: `flex-1 text-sm truncate ${done ? "line-through opacity-50" : ""}`, children: t.title }),
            t.priority !== "na" && /* @__PURE__ */ jsx("span", { className: `text-[9px] font-mono px-1.5 py-0.5 rounded ${pri.tone}`, children: pri.label }),
            !readOnly && /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => deleteTask(t.id),
                className: "opacity-0 group-hover:opacity-60 hover:!opacity-100",
                "aria-label": "Delete",
                children: /* @__PURE__ */ jsx(X, { className: "h-3.5 w-3.5" })
              }
            )
          ]
        },
        t.id
      );
    }) }) }),
    readOnly ? /* @__PURE__ */ jsx(Link, { to: "/planner", className: "block mt-3 text-[10px] font-mono opacity-60 hover:opacity-100 text-center border-t border-border pt-2", children: "→ manage tasks in planner" }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "mt-3 flex gap-2 relative", ref: priRef, children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            value: input,
            onChange: (e) => setInput(e.target.value),
            onKeyDown: (e) => e.key === "Enter" && add(),
            placeholder: "add a task…",
            className: "flex-1 text-sm bg-input border border-border rounded-md px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-ring"
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowPri((v) => !v),
            className: `bitos-btn !px-2 ${PRIORITY_META[priority].tone}`,
            title: "Priority",
            type: "button",
            children: [
              PRIORITY_META[priority].label,
              /* @__PURE__ */ jsx(ChevronDown, { className: "h-3 w-3" })
            ]
          }
        ),
        /* @__PURE__ */ jsx("button", { onClick: add, className: "bitos-btn", type: "button", children: /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4" }) }),
        showPri && /* @__PURE__ */ jsx("div", { className: "absolute right-10 bottom-full mb-2 z-[120] bitos-window p-1 flex flex-col text-xs min-w-[110px] shadow-2xl", children: ["high", "medium", "low", "na"].map((p) => /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => {
              setPriority(p);
              setShowPri(false);
            },
            className: `text-left px-2 py-1.5 rounded text-[11px] font-mono flex items-center gap-2 hover:bg-secondary ${priority === p ? "ring-1 ring-primary" : ""}`,
            type: "button",
            children: [
              /* @__PURE__ */ jsx("span", { className: `inline-block h-2.5 w-2.5 rounded-sm ${PRIORITY_META[p].tone.split(" ")[0]}` }),
              PRIORITY_META[p].label
            ]
          },
          p
        )) })
      ] }),
      tasks.length > 0 && /* @__PURE__ */ jsx(Link, { to: "/planner", className: "block mt-2 text-[10px] font-mono opacity-60 hover:opacity-100", children: "→ open planner" })
    ] })
  ] });
}
function ScheduleWidget() {
  const events = useBitStore((s) => s.events);
  const deleteEvent = useBitStore((s) => s.deleteEvent);
  const today = toISODate();
  const upcoming = events.filter((e) => e.date >= today).sort((a, b) => a.date + (a.time ?? "") < b.date + (b.time ?? "") ? -1 : 1).slice(0, 6);
  return /* @__PURE__ */ jsx(
    RetroWindow,
    {
      title: "today.cal",
      icon: /* @__PURE__ */ jsx(CalendarDays, { className: "h-3.5 w-3.5" }),
      subtitle: upcoming.length ? `${upcoming.length} upcoming` : "no events",
      children: upcoming.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "py-6 text-center", children: [
        /* @__PURE__ */ jsx("div", { className: "font-mono text-xs opacity-60 mb-2", children: "// agenda empty" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm opacity-80", children: "Schedule events from the planner." }),
        /* @__PURE__ */ jsx(Link, { to: "/planner", className: "bitos-btn inline-flex mt-3", children: "→ open planner" })
      ] }) : /* @__PURE__ */ jsx("ul", { className: "space-y-2", children: upcoming.map((e) => /* @__PURE__ */ jsxs(
        "li",
        {
          className: "group flex items-center gap-3 rounded-md border border-border p-2 bg-secondary/40",
          children: [
            /* @__PURE__ */ jsx("span", { className: "font-display text-lg text-primary tabular-nums w-14 shrink-0", children: e.time || "—" }),
            /* @__PURE__ */ jsxs("span", { className: "flex-1 text-sm truncate", children: [
              /* @__PURE__ */ jsx("span", { className: "opacity-60 mr-2 font-mono text-[10px]", children: e.date === today ? "today" : e.date.slice(5) }),
              e.title
            ] }),
            e.tag && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent text-accent-foreground", children: e.tag }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => deleteEvent(e.id),
                className: "opacity-0 group-hover:opacity-60 hover:!opacity-100",
                children: /* @__PURE__ */ jsx(X, { className: "h-3.5 w-3.5" })
              }
            )
          ]
        },
        e.id
      )) })
    }
  );
}
export {
  ScheduleWidget as S,
  TasksWidget as T
};
