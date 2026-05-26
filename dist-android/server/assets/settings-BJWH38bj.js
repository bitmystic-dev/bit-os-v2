import { jsx, jsxs } from "react/jsx-runtime";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { u as useAuth, b as useTheme, T as THEMES, W as WALLPAPERS } from "./router-COnDTqWZ.js";
import "framer-motion";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "react";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
const ACCENTS = ["oklch(0.72 0.2 295)", "oklch(0.75 0.28 330)", "oklch(0.8 0.22 145)", "oklch(0.78 0.18 65)", "oklch(0.7 0.18 0)", "oklch(0.65 0.2 220)"];
function Settings() {
  const {
    user,
    signOut
  } = useAuth();
  const {
    theme,
    setTheme,
    custom,
    setCustom,
    reset
  } = useTheme();
  return /* @__PURE__ */ jsx(PageShell, { title: "settings", subtitle: "config.sys", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-3", children: [
    /* @__PURE__ */ jsx(RetroWindow, { title: "appearance.themes", children: /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-2", children: THEMES.map((t) => /* @__PURE__ */ jsxs("button", { onClick: () => setTheme(t.id), className: `text-left rounded-md border p-3 hover:border-primary transition ${theme === t.id ? "border-primary ring-2 ring-ring" : "border-border"}`, children: [
      /* @__PURE__ */ jsx("div", { className: "flex gap-1 mb-2", children: t.swatch.map((c, i) => /* @__PURE__ */ jsx("span", { className: "h-5 w-5 rounded-full border border-border", style: {
        background: c
      } }, i)) }),
      /* @__PURE__ */ jsx("div", { className: "text-sm", children: t.label })
    ] }, t.id)) }) }),
    /* @__PURE__ */ jsx(RetroWindow, { title: "appearance.wallpaper", children: /* @__PURE__ */ jsx("div", { className: "grid grid-cols-3 gap-2", children: WALLPAPERS.map((w) => /* @__PURE__ */ jsxs("button", { onClick: () => setCustom({
      wallpaper: w.id
    }), className: `group relative aspect-video rounded-md overflow-hidden border ${custom.wallpaper === w.id ? "border-primary ring-2 ring-ring" : "border-border"}`, children: [
      /* @__PURE__ */ jsx("div", { className: `absolute inset-0 bitos-${w.id === "none" ? "none" : w.id}` }),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 bottom-0 bg-background/80 text-xs px-2 py-1 font-mono", children: w.label })
    ] }, w.id)) }) }),
    /* @__PURE__ */ jsx(RetroWindow, { title: "appearance.accent", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
      /* @__PURE__ */ jsx("button", { onClick: () => setCustom({
        accent: null
      }), className: `h-9 w-9 rounded-full border-2 ${!custom.accent ? "border-foreground" : "border-border"}`, style: {
        background: "conic-gradient(red,orange,yellow,green,cyan,blue,violet,red)"
      }, title: "Theme default" }),
      ACCENTS.map((c) => /* @__PURE__ */ jsx("button", { onClick: () => setCustom({
        accent: c
      }), className: `h-9 w-9 rounded-full border-2 ${custom.accent === c ? "border-foreground" : "border-border"}`, style: {
        background: c
      } }, c))
    ] }) }),
    /* @__PURE__ */ jsx(RetroWindow, { title: "appearance.custom", children: /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex justify-between text-sm mb-1", children: [
          /* @__PURE__ */ jsx("span", { children: "Border radius" }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs opacity-70", children: [
            custom.radius,
            "px"
          ] })
        ] }),
        /* @__PURE__ */ jsx("input", { type: "range", min: 0, max: 24, value: custom.radius, onChange: (e) => setCustom({
          radius: Number(e.target.value)
        }), className: "w-full" })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex justify-between text-sm mb-1", children: [
          /* @__PURE__ */ jsx("span", { children: "Background blur" }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs opacity-70", children: [
            custom.blur,
            "px"
          ] })
        ] }),
        /* @__PURE__ */ jsx("input", { type: "range", min: 0, max: 40, value: custom.blur, onChange: (e) => setCustom({
          blur: Number(e.target.value)
        }), className: "w-full" })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex justify-between text-sm mb-1", children: [
          /* @__PURE__ */ jsx("span", { children: "Window opacity" }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono text-xs opacity-70", children: [
            custom.opacity,
            "%"
          ] })
        ] }),
        /* @__PURE__ */ jsx("input", { type: "range", min: 40, max: 100, value: custom.opacity, onChange: (e) => setCustom({
          opacity: Number(e.target.value)
        }), className: "w-full" })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("div", { className: "text-sm mb-1", children: "Density" }),
        /* @__PURE__ */ jsx("div", { className: "flex gap-2", children: ["compact", "comfy", "spacious"].map((d) => /* @__PURE__ */ jsx("button", { onClick: () => setCustom({
          density: d
        }), className: `bitos-btn ${custom.density === d ? "!bg-primary !text-primary-foreground" : ""}`, children: d }, d)) })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: reset, className: "bitos-btn", children: "reset to defaults" })
    ] }) }),
    /* @__PURE__ */ jsx(RetroWindow, { title: "account", className: "lg:col-span-2", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [
      /* @__PURE__ */ jsx("div", { className: "h-14 w-14 rounded-full bg-gradient-to-br from-primary to-accent border border-border" }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
        /* @__PURE__ */ jsx("div", { className: "font-display text-xl truncate", children: user?.displayName || "operator" }),
        /* @__PURE__ */ jsx("div", { className: "text-xs font-mono opacity-70 truncate", children: user?.email })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: signOut, className: "bitos-btn", children: "sign out" })
    ] }) })
  ] }) });
}
export {
  Settings as component
};
