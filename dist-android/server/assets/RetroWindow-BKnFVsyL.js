import { jsxs, jsx } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { c as cn } from "./utils-H80jjgLf.js";
function RetroWindow({
  title,
  subtitle,
  icon,
  actions,
  className,
  bodyClassName,
  children,
  delay = 0,
  noPadding
}) {
  return /* @__PURE__ */ jsxs(
    motion.section,
    {
      initial: { opacity: 0, y: 14, scale: 0.98 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] },
      className: cn("bitos-window relative flex flex-col", className),
      children: [
        /* @__PURE__ */ jsxs("header", { className: "bitos-titlebar", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxs("span", { className: "bitos-titlebar-dots", children: [
              /* @__PURE__ */ jsx("span", { className: "bitos-dot", style: { background: "#ff5f57" } }),
              /* @__PURE__ */ jsx("span", { className: "bitos-dot", style: { background: "#febc2e" } }),
              /* @__PURE__ */ jsx("span", { className: "bitos-dot", style: { background: "#28c840" } })
            ] }),
            icon && /* @__PURE__ */ jsx("span", { className: "ml-1 opacity-90", children: icon }),
            /* @__PURE__ */ jsx("h3", { className: "text-sm sm:text-base truncate", children: title }),
            subtitle && /* @__PURE__ */ jsxs("span", { className: "hidden sm:inline text-xs opacity-70 truncate", children: [
              "— ",
              subtitle
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 text-xs opacity-90", children: actions })
        ] }),
        /* @__PURE__ */ jsx("div", { className: cn("flex-1", !noPadding && "p-4 sm:p-5", bodyClassName), children })
      ]
    }
  );
}
export {
  RetroWindow as R
};
