import { jsx, jsxs } from "react/jsx-runtime";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { BookOpen } from "lucide-react";
import "framer-motion";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
const courses = [{
  code: "CS-401",
  name: "Distributed Systems",
  progress: 62,
  next: "Ch 5 — Consensus"
}, {
  code: "LIT-220",
  name: "Modern Fiction",
  progress: 38,
  next: "Murakami essay"
}, {
  code: "MTH-310",
  name: "Linear Algebra",
  progress: 81,
  next: "Eigenproblems"
}, {
  code: "ART-101",
  name: "Visual Composition",
  progress: 24,
  next: "Color theory"
}];
function Syllabus() {
  return /* @__PURE__ */ jsx(PageShell, { title: "syllabus", subtitle: "study OS", children: /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: courses.map((c) => /* @__PURE__ */ jsxs(RetroWindow, { title: `${c.code.toLowerCase()}.course`, icon: /* @__PURE__ */ jsx(BookOpen, { className: "h-3.5 w-3.5" }), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between gap-3", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-display text-xl", children: c.name }),
      /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs opacity-70", children: [
        c.progress,
        "%"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "mt-2 h-1.5 rounded-full bg-muted overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "h-full bg-primary", style: {
      width: `${c.progress}%`
    } }) }),
    /* @__PURE__ */ jsxs("p", { className: "mt-3 text-sm opacity-80", children: [
      "Next: ",
      /* @__PURE__ */ jsx("span", { className: "text-foreground", children: c.next })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-3 flex gap-2", children: [
      /* @__PURE__ */ jsx("button", { className: "bitos-btn", children: "open" }),
      /* @__PURE__ */ jsx("button", { className: "bitos-btn", children: "add note" })
    ] })
  ] }, c.code)) }) });
}
export {
  Syllabus as component
};
