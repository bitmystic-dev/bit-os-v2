import { jsxs, jsx } from "react/jsx-runtime";
function PageShell({
  title,
  subtitle,
  action,
  children
}) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxs("div", { className: "bitos-window px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center gap-x-3 gap-y-1", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0 flex flex-wrap items-baseline gap-x-3 gap-y-1", children: [
        /* @__PURE__ */ jsx("h1", { className: "font-display text-xl sm:text-2xl md:text-3xl text-primary truncate max-w-full", children: title }),
        /* @__PURE__ */ jsxs("span", { className: "font-mono text-[10px] sm:text-xs opacity-70 truncate", children: [
          "// ",
          subtitle
        ] })
      ] }),
      action && /* @__PURE__ */ jsx("div", { className: "shrink-0", children: action })
    ] }),
    children
  ] });
}
export {
  PageShell as P
};
