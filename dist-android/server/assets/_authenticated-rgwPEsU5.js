import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useRouterState, Link, useNavigate, Outlet } from "@tanstack/react-router";
import { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, CalendarCheck, Bell, Activity, BookOpen, FolderKanban, Code2, Sparkles, Settings, Power, RefreshCw, LogOut, Search, Menu, X } from "lucide-react";
import { c as cn } from "./utils-H80jjgLf.js";
import { u as useAuth, a as useBitStore } from "./router-COnDTqWZ.js";
import { e as ensurePermission, c as cancelAll, s as schedule, h as hashId } from "./notifications-MER0dRYe.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
import "@capacitor/core";
const NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard, hint: "dash.exe" },
  { to: "/planner", label: "Planner", icon: CalendarCheck, hint: "schedule" },
  { to: "/reminders", label: "Reminders", icon: Bell, hint: "alarms" },
  { to: "/habits", label: "Habits", icon: Activity, hint: "streaks" },
  { to: "/syllabus", label: "Syllabus", icon: BookOpen, hint: "study" },
  { to: "/projects", label: "Projects", icon: FolderKanban, hint: "kanban" },
  { to: "/code", label: "Code", icon: Code2, hint: "workspace" },
  { to: "/inspiration", label: "Inspiration", icon: Sparkles, hint: "muse", soon: true },
  { to: "/settings", label: "Settings", icon: Settings, hint: "config.sys" }
];
function Sidebar({
  collapsed,
  onToggle
}) {
  const pathname = useRouterState({
    select: (s) => s.location.pathname
  });
  return /* @__PURE__ */ jsxs(
    "aside",
    {
      className: cn(
        "hidden md:flex flex-col bitos-window m-3 mr-0 sticky top-3 h-[calc(100vh-1.5rem)] transition-[width] duration-300 overflow-hidden",
        collapsed ? "w-[72px]" : "w-[240px]"
      ),
      children: [
        /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxs("span", { className: "bitos-titlebar-dots", children: [
              /* @__PURE__ */ jsx(
                "span",
                {
                  className: "bitos-dot",
                  style: { background: "#ff5f57" }
                }
              ),
              /* @__PURE__ */ jsx(
                "span",
                {
                  className: "bitos-dot",
                  style: { background: "#febc2e" }
                }
              ),
              /* @__PURE__ */ jsx(
                "span",
                {
                  className: "bitos-dot",
                  style: { background: "#28c840" }
                }
              )
            ] }),
            !collapsed && /* @__PURE__ */ jsx("span", { className: "text-sm tracking-widest", children: "BitOS://" })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: onToggle,
              className: "text-xs opacity-80 hover:opacity-100 transition-opacity",
              "aria-label": "Toggle sidebar",
              children: collapsed ? "»" : "«"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("nav", { className: "p-2 flex-1 overflow-y-auto", children: /* @__PURE__ */ jsx("ul", { className: "space-y-1", children: NAV.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
            Link,
            {
              to: item.to,
              className: cn(
                "group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors duration-150",
                active ? "bg-primary text-primary-foreground" : "hover:bg-secondary text-foreground/85"
              ),
              children: [
                active && /* @__PURE__ */ jsx(
                  motion.span,
                  {
                    layoutId: "nav-active",
                    className: "absolute inset-0 rounded-md bg-primary -z-10",
                    transition: {
                      type: "spring",
                      stiffness: 400,
                      damping: 32
                    }
                  }
                ),
                /* @__PURE__ */ jsx(Icon, { className: "h-4 w-4 shrink-0" }),
                !collapsed && /* @__PURE__ */ jsxs("span", { className: "flex-1 flex items-baseline justify-between gap-2", children: [
                  /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1.5", children: [
                    item.label,
                    item.soon && /* @__PURE__ */ jsx("span", { className: "text-[9px] font-mono px-1 py-0.5 rounded bg-accent text-accent-foreground leading-none", children: "SOON" })
                  ] }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase opacity-50 font-mono", children: item.hint })
                ] })
              ]
            }
          ) }, item.to);
        }) }) }),
        /* @__PURE__ */ jsx("div", { className: "p-3 border-t border-border min-h-[58px] flex items-center", children: !collapsed && /* @__PURE__ */ jsxs("div", { className: "font-mono text-[11px] leading-tight text-foreground/75 overflow-hidden whitespace-nowrap w-full", children: [
          /* @__PURE__ */ jsx("div", { className: "flex items-center overflow-hidden", children: /* @__PURE__ */ jsx("span", { className: "terminal-typing", children: "root@bit-os:~# whos" }) }),
          /* @__PURE__ */ jsx("div", { className: "terminal-result opacity-80 pl-[10px]", children: "Sai Pranav (a.k.a BitMystic)" })
        ] }) })
      ]
    }
  );
}
async function getVersion() {
  try {
    const response = await fetch("/version.txt");
    return (await response.text()).trim();
  } catch {
    return "unknown";
  }
}
function PowerMenu() {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState("v0.2.0");
  const ref = useRef(null);
  const navigate = useNavigate();
  const { signOut } = useAuth();
  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    getVersion().then(setVersion).catch(() => {
    });
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  const Item = ({ icon: Icon, label, onClick, danger }) => /* @__PURE__ */ jsxs(
    "button",
    {
      onClick: () => {
        onClick();
        setOpen(false);
      },
      className: `w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-left transition-colors ${danger ? "hover:bg-destructive hover:text-destructive-foreground" : "hover:bg-secondary"}`,
      children: [
        /* @__PURE__ */ jsx(Icon, { className: "h-4 w-4 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: label })
      ]
    }
  );
  return /* @__PURE__ */ jsxs("div", { className: "relative", ref, children: [
    /* @__PURE__ */ jsx(
      "button",
      {
        onClick: () => setOpen((v) => !v),
        className: "bitos-btn !px-2",
        "aria-label": "Power menu",
        "aria-expanded": open,
        title: "Power",
        children: /* @__PURE__ */ jsx(Power, { className: "h-4 w-4" })
      }
    ),
    /* @__PURE__ */ jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: -4, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -4, scale: 0.97 },
        transition: { duration: 0.14, ease: "easeOut" },
        className: "absolute right-0 mt-2 w-56 bitos-window p-2 z-[100] shadow-2xl origin-top-right rounded-lg",
        children: [
          /* @__PURE__ */ jsx("div", { className: "bitos-titlebar -mx-2 -mt-2 mb-2 text-xs rounded-t-lg", children: "power.sys" }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-0.5", children: [
            /* @__PURE__ */ jsx(Item, { icon: RefreshCw, label: "Reload BitOS", onClick: () => window.location.reload() }),
            /* @__PURE__ */ jsx("div", { className: "my-1 h-px bg-border" }),
            /* @__PURE__ */ jsx(Item, { icon: LogOut, label: "Sign Out", danger: true, onClick: async () => {
              await signOut();
              navigate({ to: "/login" });
            } })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "mt-2 px-2 py-1 text-[10px] font-mono opacity-60 border-t border-border pt-2", children: [
            "BitOS ",
            version
          ] })
        ]
      }
    ) })
  ] });
}
function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const tasks = useBitStore((s) => s.tasks);
  const events = useBitStore((s) => s.events);
  const habits = useBitStore((s) => s.habits);
  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) {
      return NAV.filter((n) => !n.soon).slice(0, 6).map((n) => ({
        id: n.to,
        type: "page",
        title: n.label,
        sub: n.hint,
        to: n.to
      }));
    }
    const out = [];
    for (const t of tasks) if (t.title.toLowerCase().includes(term))
      out.push({ id: "t-" + t.id, type: "task", title: t.title, sub: t.status === "done" ? "done" : t.priority, to: "/planner" });
    for (const e of events) if (e.title.toLowerCase().includes(term))
      out.push({ id: "e-" + e.id, type: "event", title: e.title, sub: `${e.date}${e.time ? " " + e.time : ""}`, to: "/planner" });
    for (const h of habits) if (h.name.toLowerCase().includes(term))
      out.push({ id: "h-" + h.id, type: "habit", title: h.name, sub: "habit", to: "/habits" });
    for (const n of NAV) if (n.label.toLowerCase().includes(term))
      out.push({ id: "p-" + n.to, type: "page", title: n.label, sub: "page", to: n.to });
    return out.slice(0, 12);
  }, [q, tasks, events, habits]);
  const go = (to) => {
    setOpen(false);
    setQ("");
    navigate({ to });
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex-1 max-w-md relative", ref, children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 px-2 py-1 rounded-md bg-secondary/60", children: [
      /* @__PURE__ */ jsx(Search, { className: "h-4 w-4 opacity-60" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          ref: inputRef,
          value: q,
          onChange: (e) => {
            setQ(e.target.value);
            setOpen(true);
          },
          onFocus: () => setOpen(true),
          placeholder: "Search...",
          className: "bg-transparent outline-none text-sm flex-1 placeholder:opacity-60 min-w-0"
        }
      ),
      /* @__PURE__ */ jsx("kbd", { className: "hidden sm:inline text-[10px] font-mono opacity-60 border border-border rounded px-1.5 py-0.5", children: "Ctrl / ⌘ + K" })
    ] }),
    open && /* @__PURE__ */ jsxs("div", { className: "absolute left-0 right-0 mt-2 bitos-window p-1 z-[100] shadow-2xl max-h-[60vh] overflow-y-auto", children: [
      /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar -mx-1 -mt-1 mb-1 text-xs", children: [
        "search.sys",
        q ? ` — “${q}”` : ""
      ] }),
      hits.length === 0 ? /* @__PURE__ */ jsx("div", { className: "px-3 py-4 text-xs font-mono opacity-60 text-center", children: "no matches in your universe" }) : /* @__PURE__ */ jsx("ul", { className: "space-y-0.5", children: hits.map((h) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => go(h.to),
          className: "w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-secondary text-left",
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[9px] font-mono uppercase opacity-60 w-12", children: h.type }),
            /* @__PURE__ */ jsx("span", { className: "text-sm flex-1 truncate", children: h.title }),
            h.sub && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono opacity-50", children: h.sub })
          ]
        }
      ) }, h.id)) })
    ] })
  ] });
}
function TopBar({ onMobileMenu }) {
  return /* @__PURE__ */ jsxs("header", { className: "bitos-window mx-2 sm:mx-3 mt-2 sm:mt-3 flex items-center gap-2 px-2 sm:px-3 py-2 relative z-[40] overflow-visible min-w-0", children: [
    /* @__PURE__ */ jsx(
      "button",
      {
        onClick: onMobileMenu,
        className: "md:hidden bitos-btn !px-2 !py-1.5 shrink-0",
        "aria-label": "Open menu",
        children: /* @__PURE__ */ jsx(Menu, { className: "h-4 w-4" })
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "flex-1 min-w-0", children: /* @__PURE__ */ jsx(GlobalSearch, {}) }),
    /* @__PURE__ */ jsx("div", { className: "flex items-center shrink-0", children: /* @__PURE__ */ jsx(PowerMenu, {}) })
  ] });
}
function MobileNav({ open, onClose }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  return /* @__PURE__ */ jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.18 },
        className: "fixed inset-0 z-[200] bg-background/70 backdrop-blur-sm md:hidden",
        onClick: onClose
      }
    ),
    /* @__PURE__ */ jsxs(
      motion.aside,
      {
        initial: { x: "-100%" },
        animate: { x: 0 },
        exit: { x: "-100%" },
        transition: { type: "spring", stiffness: 320, damping: 32 },
        className: "fixed top-0 left-0 bottom-0 z-[210] w-[80vw] max-w-[300px] bitos-window m-2 md:hidden flex flex-col overflow-hidden",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar", children: [
            /* @__PURE__ */ jsx("span", { className: "text-sm tracking-widest truncate", children: "BitOS://menu" }),
            /* @__PURE__ */ jsx("button", { onClick: onClose, "aria-label": "Close", className: "shrink-0", children: /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }) })
          ] }),
          /* @__PURE__ */ jsx("nav", { className: "p-2 flex-1 overflow-y-auto", children: /* @__PURE__ */ jsx("ul", { className: "space-y-1", children: NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to;
            return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
              Link,
              {
                to: item.to,
                onClick: onClose,
                className: cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm min-w-0",
                  active ? "bg-primary text-primary-foreground" : "hover:bg-secondary"
                ),
                children: [
                  /* @__PURE__ */ jsx(Icon, { className: "h-4 w-4 shrink-0" }),
                  /* @__PURE__ */ jsxs("span", { className: "flex-1 flex items-center gap-1.5 min-w-0", children: [
                    /* @__PURE__ */ jsx("span", { className: "truncate", children: item.label }),
                    item.soon && /* @__PURE__ */ jsx("span", { className: "text-[9px] font-mono px-1 py-0.5 rounded bg-accent text-accent-foreground leading-none shrink-0", children: "SOON" })
                  ] }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono opacity-50 shrink-0", children: item.hint })
                ]
              }
            ) }, item.to);
          }) }) })
        ]
      }
    )
  ] }) });
}
function NotificationSync() {
  const events = useBitStore((s) => s.events);
  const tasks = useBitStore((s) => s.tasks);
  const loaded = useBitStore((s) => s.loaded);
  useEffect(() => {
    if (!loaded || typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      const ok = await ensurePermission();
      if (!ok || cancelled) return;
      await cancelAll();
      const now = Date.now();
      for (const e of events) {
        const t = e.time ? `${e.date}T${e.time}` : `${e.date}T09:00`;
        const at = new Date(t);
        if (isNaN(at.getTime()) || at.getTime() <= now) continue;
        await schedule({
          id: hashId("event:" + e.id),
          title: `BitOS · ${e.tag || "event"}`,
          body: e.title,
          at
        });
      }
      for (const t of tasks) {
        if (!t.dueDate || t.status === "done") continue;
        const at = /* @__PURE__ */ new Date(`${t.dueDate}T09:00`);
        if (isNaN(at.getTime()) || at.getTime() <= now) continue;
        await schedule({
          id: hashId("task:" + t.id),
          title: "BitOS · task due",
          body: t.title,
          at
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [events, tasks, loaded]);
  return null;
}
const VERSION_URL = "https://raw.githubusercontent.com/bitmystic-dev/bitos/refs/heads/main/version.json";
const WHATSNEW_URL = "https://raw.githubusercontent.com/bitmystic-dev/bitos/refs/heads/main/whatsnew.json";
const SNOOZE_KEY = "bitos:update-snooze";
async function getLocalVersion() {
  try {
    const r = await fetch("/version.txt", { cache: "no-store" });
    return (await r.text()).trim().replace(/^v/, "");
  } catch {
    return "0.0.0";
  }
}
async function getRemote() {
  try {
    const [v, w] = await Promise.all([
      fetch(VERSION_URL, { cache: "no-store" }).then((r) => r.json()),
      fetch(WHATSNEW_URL, { cache: "no-store" }).then((r) => r.json()).catch(() => ({ version: "", items: [] }))
    ]);
    if (!v?.version) return null;
    return { version: v, whatsnew: w };
  } catch (e) {
    console.warn("[updater] fetch failed", e);
    return null;
  }
}
function cmpVersion(a, b) {
  const parse = (s) => s.replace(/^v/, "").split(/[.-]/).map((x) => Number(x) || 0);
  const pa = parse(a), pb = parse(b);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const da = pa[i] ?? 0, db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}
function isSnoozed(version) {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    if (!raw) return false;
    const { v, day } = JSON.parse(raw);
    return v === version && day === todayKey();
  } catch {
    return false;
  }
}
function snooze(version) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SNOOZE_KEY, JSON.stringify({ v: version, day: todayKey() }));
}
function todayKey() {
  const d = /* @__PURE__ */ new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
async function openInBrowser(url) {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
      return;
    }
  } catch {
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
function UpdateChecker() {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [local, remote] = await Promise.all([getLocalVersion(), getRemote()]);
      if (cancelled || !remote) return;
      if (cmpVersion(remote.version.version, local) > 0) {
        setData({ v: remote.version, w: remote.whatsnew });
        if (!isSnoozed(remote.version.version) || remote.version.mandatory) setOpen(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  if (!open || !data) return null;
  const { v, w } = data;
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bitos-window max-w-md w-full", children: [
    /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar", children: [
      /* @__PURE__ */ jsx("span", { className: "text-sm", children: "update.available" }),
      !v.mandatory && /* @__PURE__ */ jsx("button", { onClick: () => setOpen(false), className: "text-xs opacity-80 hover:opacity-100", "aria-label": "close", children: "×" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "font-display text-2xl text-primary", children: [
          "BitOS v",
          v.version
        ] }),
        w.date && /* @__PURE__ */ jsx("div", { className: "font-mono text-[10px] opacity-60", children: w.date })
      ] }),
      w.title && /* @__PURE__ */ jsx("div", { className: "font-display text-base", children: w.title }),
      w.items?.length > 0 && /* @__PURE__ */ jsx("ul", { className: "text-sm space-y-1 max-h-48 overflow-auto pr-2", children: w.items.map((it, i) => /* @__PURE__ */ jsxs("li", { className: "flex gap-2", children: [
        /* @__PURE__ */ jsx("span", { className: "text-primary", children: "›" }),
        /* @__PURE__ */ jsx("span", { children: it })
      ] }, i)) }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2 pt-2", children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            className: "bitos-btn !bg-primary !text-primary-foreground flex-1",
            onClick: () => {
              void openInBrowser(v.apkUrl);
              setOpen(false);
            },
            children: "Install Update"
          }
        ),
        !v.mandatory && /* @__PURE__ */ jsx(
          "button",
          {
            className: "bitos-btn flex-1",
            onClick: () => {
              snooze(v.version);
              setOpen(false);
            },
            children: "Remind Me Later"
          }
        )
      ] })
    ] })
  ] }) });
}
function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen flex w-full overflow-x-hidden", children: [
    /* @__PURE__ */ jsx(Sidebar, { collapsed, onToggle: () => setCollapsed((v) => !v) }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col min-w-0", children: [
      /* @__PURE__ */ jsx("div", { className: mobileOpen ? "hidden md:block" : "block", children: /* @__PURE__ */ jsx(TopBar, { onMobileMenu: () => setMobileOpen(true) }) }),
      /* @__PURE__ */ jsx("main", { className: "flex-1 p-2 sm:p-3 min-w-0", children })
    ] }),
    /* @__PURE__ */ jsx(MobileNav, { open: mobileOpen, onClose: () => setMobileOpen(false) }),
    /* @__PURE__ */ jsx(NotificationSync, {}),
    /* @__PURE__ */ jsx(UpdateChecker, {})
  ] });
}
function AuthedLayout() {
  return /* @__PURE__ */ jsx(AppLayout, { children: /* @__PURE__ */ jsx(Outlet, {}) });
}
export {
  AuthedLayout as component
};
