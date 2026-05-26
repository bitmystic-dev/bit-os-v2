import { jsxs, jsx } from "react/jsx-runtime";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { motion } from "framer-motion";
import { Sparkles, Bell } from "lucide-react";
function ComingSoon({
  moduleName,
  tagline,
  blurb,
  features
}) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "bitos-window px-4 py-3 flex flex-wrap items-baseline gap-x-4 gap-y-1", children: [
      /* @__PURE__ */ jsx("h1", { className: "font-display text-2xl sm:text-3xl text-primary", children: moduleName }),
      /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs opacity-70", children: [
        "// ",
        tagline
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "ml-auto inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-1 rounded-full bg-accent text-accent-foreground", children: [
        /* @__PURE__ */ jsx(Sparkles, { className: "h-3 w-3" }),
        " COMING SOON"
      ] })
    ] }),
    /* @__PURE__ */ jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        className: "bitos-window p-8 sm:p-12 text-center relative overflow-hidden",
        children: [
          /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-aurora opacity-40 -z-10" }),
          /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-scanlines opacity-20 pointer-events-none" }),
          /* @__PURE__ */ jsx("div", { className: "font-display text-6xl sm:text-7xl text-primary cursor-blink", children: "SYSTEM INITIALIZING" }),
          /* @__PURE__ */ jsx("p", { className: "mt-4 max-w-xl mx-auto text-sm opacity-80", children: blurb }),
          /* @__PURE__ */ jsx("div", { className: "mt-6 inline-flex items-center gap-2", children: /* @__PURE__ */ jsxs("button", { className: "bitos-btn !bg-primary !text-primary-foreground", children: [
            /* @__PURE__ */ jsx(Bell, { className: "h-3.5 w-3.5" }),
            " notify me when ready"
          ] }) })
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: features.map((f, i) => /* @__PURE__ */ jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { delay: 0.1 + i * 0.05 },
        className: "bitos-window p-4 hover:border-primary transition",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between", children: [
            /* @__PURE__ */ jsx("h3", { className: "font-display text-lg text-primary", children: f.name }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono opacity-50", children: "v0.next" })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "mt-1.5 text-sm opacity-80", children: f.desc }),
          /* @__PURE__ */ jsx("div", { className: "mt-3 h-1 rounded-full bg-muted overflow-hidden", children: /* @__PURE__ */ jsx(
            motion.div,
            {
              initial: { width: 0 },
              animate: { width: `${20 + i * 15}%` },
              transition: { duration: 1.2, delay: 0.3 + i * 0.1 },
              className: "h-full bg-primary"
            }
          ) })
        ]
      },
      f.name
    )) })
  ] });
}
function Inspiration() {
  return /* @__PURE__ */ jsx(PageShell, { title: "inspiration", subtitle: "muse.feed", children: /* @__PURE__ */ jsx(ComingSoon, { moduleName: "inspiration.muse", tagline: "curated feed — coming soon", blurb: "A hand-tuned stream of art, reads, music and code to fuel your next project.", features: [{
    name: "Feed",
    desc: "Daily drops across art, code, and writing."
  }, {
    name: "Save",
    desc: "Pin items to your personal vault."
  }, {
    name: "Share",
    desc: "Send finds to friends inside BitOS."
  }] }) });
}
export {
  Inspiration as component
};
