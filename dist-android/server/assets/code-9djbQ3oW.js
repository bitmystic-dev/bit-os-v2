import { jsx, jsxs } from "react/jsx-runtime";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import "framer-motion";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
const tree = ["src/", "  bitos/", "    core.ts", "    widgets.ts", "  index.tsx", "README.md"];
const snippet = `// bitos/core.ts
export const boot = async () => {
  await mount('dashboard')
  await load('widgets')
  return { status: 'alive' }
}`;
function CodeWorkspace() {
  return /* @__PURE__ */ jsx(PageShell, { title: "code", subtitle: "hack the universe", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-4 gap-3", children: [
    /* @__PURE__ */ jsx(RetroWindow, { title: "explorer", children: /* @__PURE__ */ jsx("ul", { className: "font-mono text-xs space-y-0.5", children: tree.map((t) => /* @__PURE__ */ jsx("li", { className: "hover:bg-secondary/60 px-1 rounded cursor-pointer", children: t }, t)) }) }),
    /* @__PURE__ */ jsx("div", { className: "lg:col-span-2", children: /* @__PURE__ */ jsx(RetroWindow, { title: "core.ts", subtitle: "edited 2m ago", bodyClassName: "!p-0", children: /* @__PURE__ */ jsx("pre", { className: "p-4 font-mono text-sm leading-relaxed overflow-x-auto", children: /* @__PURE__ */ jsx("code", { children: snippet }) }) }) }),
    /* @__PURE__ */ jsx(RetroWindow, { title: "terminal", bodyClassName: "!p-0", children: /* @__PURE__ */ jsxs("div", { className: "p-4 font-mono text-xs space-y-1 min-h-48", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-accent", children: "$" }),
        " bitos boot"
      ] }),
      /* @__PURE__ */ jsx("div", { className: "opacity-70", children: "› mounting dashboard…" }),
      /* @__PURE__ */ jsx("div", { className: "opacity-70", children: "› loading 9 widgets" }),
      /* @__PURE__ */ jsx("div", { className: "text-primary", children: "✓ status: alive" }),
      /* @__PURE__ */ jsxs("div", { className: "cursor-blink", children: [
        /* @__PURE__ */ jsx("span", { className: "text-accent", children: "$" }),
        " "
      ] })
    ] }) })
  ] }) });
}
export {
  CodeWorkspace as component
};
