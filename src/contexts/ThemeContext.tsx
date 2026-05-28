import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useBitStore } from "@/lib/store";
import { useBitSys } from "@/lib/bitsys";

export type ThemeName = "light" | "dark" | "retro" | "cyber" | "hacker" | "cozy" | "sakura" | "midnight" | "executive";
export type Wallpaper =
  | "none" | "aurora" | "grid" | "stars" | "scanlines" | "mesh"
  | "dots" | "diagonal" | "circuit" | "hex" | "crt" | "matrix" | "waves" | "noise";

export const THEMES: { id: ThemeName; label: string; swatch: string[]; purchasable?: boolean }[] = [
  { id: "light",    label: "Light",       swatch: ["#f7f5ee", "#6d4cf2", "#f4a261"] },
  { id: "dark",     label: "Dark",        swatch: ["#1a1530", "#b89aff", "#f4a261"] },
  { id: "retro",    label: "Windows 95",  swatch: ["#008080", "#c0c0c0", "#000080"] },
  { id: "cyber",    label: "Cyberpunk",   swatch: ["#1a0b2e", "#ff2a9d", "#00f0ff"] },
  { id: "hacker",   label: "Hacker",      swatch: ["#0a1a0a", "#39ff14", "#80ff80"] },
  { id: "cozy",     label: "Cozy",        swatch: ["#efe2cf", "#8b5a3c", "#d99a5b"] },
  { id: "sakura",   label: "Sakura",      swatch: ["#fde7ef", "#ff6b9d", "#ffc1d6"] },
  { id: "midnight", label: "Midnight",    swatch: ["#15082b", "#a064ff", "#ff7ad9"] },
  { id: "executive",label: "Executive",   swatch: ["#0a0a0a", "#c8c8cf", "#8a8a92"], purchasable: true },
];

export const WALLPAPERS: { id: Wallpaper; label: string }[] = [
  { id: "none", label: "None" }, { id: "aurora", label: "Aurora" }, { id: "grid", label: "Grid" },
  { id: "dots", label: "Dots" }, { id: "diagonal", label: "Diagonal" }, { id: "circuit", label: "Circuit" },
  { id: "hex", label: "Hex" }, { id: "stars", label: "Stars" }, { id: "scanlines", label: "Scanlines" },
  { id: "crt", label: "CRT" }, { id: "matrix", label: "Matrix" }, { id: "waves", label: "Waves" },
  { id: "mesh", label: "Mesh" }, { id: "noise", label: "Noise" },
];

export type SectionColorKey =
  | "topbar" | "sidebar" | "widgetTitle" | "widgetBody" | "widgetBorder"
  | "button" | "hover" | "focus" | "scrollbar" | "plannerAccent" | "reminderAccent" | "studyAccent";

export type SectionColors = Partial<Record<SectionColorKey, string>>;

type Customization = {
  radius: number; blur: number; density: "compact" | "comfy" | "spacious";
  fontDisplay: string; wallpaper: Wallpaper; opacity: number;
  accent: string | null; sectionColors: SectionColors;
};

type Ctx = {
  theme: ThemeName; resolved: ThemeName;
  setTheme: (t: ThemeName) => void;
  custom: Customization; setCustom: (c: Partial<Customization>) => void;
  setSectionColor: (key: SectionColorKey, value: string | null) => void;
  reset: () => void;
};

const ThemeContext = createContext<Ctx | null>(null);

const THEME_CLASSES = ["dark", "theme-retro", "theme-cyber", "theme-hacker", "theme-cozy", "theme-sakura", "theme-midnight", "theme-executive"];

const DEFAULT_CUSTOM: Customization = {
  radius: 12, blur: 8, density: "comfy", fontDisplay: "VT323",
  wallpaper: "aurora", opacity: 92, accent: null, sectionColors: {},
};

const SECTION_CSS_VAR: Record<SectionColorKey, string> = {
  topbar: "--c-topbar", sidebar: "--c-sidebar", widgetTitle: "--c-widget-title",
  widgetBody: "--c-widget-body", widgetBorder: "--c-widget-border", button: "--c-button",
  hover: "--c-hover", focus: "--c-focus", scrollbar: "--c-scrollbar",
  plannerAccent: "--c-planner", reminderAccent: "--c-reminder", studyAccent: "--c-study",
};

function applyTheme(resolved: ThemeName) {
  const root = document.documentElement;
  THEME_CLASSES.forEach((c) => root.classList.remove(c));
  if (resolved === "dark") root.classList.add("dark");
  else if (resolved !== "light") root.classList.add(`theme-${resolved}`);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>("dark");
  const [custom, setCustomState] = useState<Customization>(DEFAULT_CUSTOM);
  const hydrated = useRef(false);

  useEffect(() => {
    const saved = localStorage.getItem("bitos-theme") as ThemeName | null;
    if (saved && saved !== ("system" as any) && saved !== ("retromac" as any)) setThemeState(saved);
    const c = localStorage.getItem("bitos-custom");
    if (c) { try { setCustomState((prev) => ({ ...prev, ...JSON.parse(c) })); } catch {} }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    const apply = () => {
      const s = useBitStore.getState().settings;
      let t = s?.theme as ThemeName | undefined;
      if (t === ("retromac" as any)) t = "dark";
      if (t && t !== ("system" as any)) {
        // Gate purchasable themes
        const def = THEMES.find((x) => x.id === t);
        if (def?.purchasable && !useBitSys.getState().ownsTheme(t)) t = "dark";
        if (t) setThemeState(t);
      }
      if (s?.custom) setCustomState((prev) => ({ ...prev, ...s.custom, sectionColors: { ...(prev.sectionColors), ...(s.custom?.sectionColors ?? {}) } }));
    };
    window.addEventListener("bitos:settings-loaded", apply);
    return () => window.removeEventListener("bitos:settings-loaded", apply);
  }, []);

  const resolved = theme;

  useEffect(() => {
    applyTheme(resolved);
    const root = document.documentElement;
    root.style.setProperty("--radius", `${custom.radius / 16}rem`);
    root.style.setProperty("--bitos-blur", `${custom.blur}px`);
    root.style.setProperty("--bitos-window-opacity", String(custom.opacity / 100));
    if (custom.accent) {
      root.style.setProperty("--primary", custom.accent);
      root.style.setProperty("--ring", custom.accent);
    } else {
      root.style.removeProperty("--primary");
      root.style.removeProperty("--ring");
    }
    (Object.keys(SECTION_CSS_VAR) as SectionColorKey[]).forEach((k) => {
      const v = custom.sectionColors?.[k];
      const css = SECTION_CSS_VAR[k];
      if (v) root.style.setProperty(css, v);
      else root.style.removeProperty(css);
    });
  }, [resolved, custom]);

  const setTheme = (t: ThemeName) => {
    const def = THEMES.find((x) => x.id === t);
    if (def?.purchasable && !useBitSys.getState().ownsTheme(t)) {
      return; // silently refuse — store handles purchase flow
    }
    setThemeState(t);
    localStorage.setItem("bitos-theme", t);
    if (useBitStore.getState().userId) useBitStore.getState().saveSettings({ theme: t });
  };
  const setCustom = (c: Partial<Customization>) => {
    setCustomState((prev) => {
      const next = { ...prev, ...c };
      localStorage.setItem("bitos-custom", JSON.stringify(next));
      if (useBitStore.getState().userId) useBitStore.getState().saveSettings({ custom: next });
      return next;
    });
  };
  const setSectionColor = (key: SectionColorKey, value: string | null) => {
    setCustomState((prev) => {
      const sc = { ...(prev.sectionColors ?? {}) };
      if (value) sc[key] = value;
      else delete sc[key];
      const next = { ...prev, sectionColors: sc };
      localStorage.setItem("bitos-custom", JSON.stringify(next));
      if (useBitStore.getState().userId) useBitStore.getState().saveSettings({ custom: next });
      return next;
    });
  };
  const reset = () => {
    setCustomState(DEFAULT_CUSTOM);
    localStorage.setItem("bitos-custom", JSON.stringify(DEFAULT_CUSTOM));
    if (useBitStore.getState().userId) useBitStore.getState().saveSettings({ custom: DEFAULT_CUSTOM });
  };

  const value = useMemo(
    () => ({ theme, resolved, setTheme, custom, setCustom, setSectionColor, reset }),
    [theme, resolved, custom],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
