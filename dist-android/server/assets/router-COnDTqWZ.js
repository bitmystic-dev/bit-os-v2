import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, useRouter, Link, Outlet, HeadContent, Scripts, createFileRoute, lazyRouteComponent, redirect, createRouter } from "@tanstack/react-router";
import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useRef, useEffect, useMemo, createContext, useContext } from "react";
import { create } from "zustand";
import { getFirestore, onSnapshot, setDoc, deleteDoc, doc, collection } from "firebase/firestore";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut as signOut$1, createUserWithEmailAndPassword, updateProfile, signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from "firebase/auth";
const appCss = "./assets/styles-BlqE8ybj.css";
const firebaseConfig = {
  apiKey: "AIzaSyAGJyfDDnoIyb9DeE9ixFK32Wmptq_wiKE",
  authDomain: "bitos-auth.firebaseapp.com",
  projectId: "bitos-auth",
  storageBucket: "bitos-auth.firebasestorage.app",
  messagingSenderId: "630836558945",
  appId: "1:630836558945:web:a57cb47297ad4b8bf03e20"
};
let _app = null;
let _auth = null;
let _db = null;
function ensure() {
  if (typeof window === "undefined") return;
  if (!_app) _app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  if (!_auth) _auth = getAuth(_app);
  if (!_db) _db = getFirestore(_app);
}
function getFbAuth() {
  ensure();
  return _auth;
}
function getFbDb() {
  ensure();
  return _db;
}
const EMPTY = { tasks: [], habits: [], events: [], notes: "", projects: [], settings: {} };
let unsubMain = null;
let unsubHabits = null;
let saveTimer = null;
let skipNextSnapshot = false;
function userDoc(uid) {
  return doc(getFbDb(), "users", uid);
}
function habitsCol(uid) {
  return collection(getFbDb(), "users", uid, "habits");
}
function habitDoc(uid, hid) {
  return doc(getFbDb(), "users", uid, "habits", hid);
}
function writeHabit(uid, h) {
  setDoc(habitDoc(uid, h.id), { ...h, updatedAt: Date.now() }, { merge: true }).catch((e) => console.error("[bitos] habit save failed", e));
}
function removeHabit(uid, id) {
  deleteDoc(habitDoc(uid, id)).catch((e) => console.error("[bitos] habit delete failed", e));
}
function scheduleSave(uid, data) {
  if (typeof window === "undefined") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    skipNextSnapshot = true;
    setDoc(userDoc(uid), { ...data, updatedAt: Date.now() }, { merge: true }).catch(
      (e) => console.error("[bitos] firestore save failed", e)
    );
  }, 250);
}
const useBitStore = create((set, get) => {
  const persist = () => {
    const s = get();
    if (!s.userId) return;
    scheduleSave(s.userId, {
      tasks: s.tasks,
      events: s.events,
      notes: s.notes,
      projects: s.projects,
      settings: s.settings
    });
  };
  const mutateProject = (projectId, fn) => {
    set((s) => ({ projects: s.projects.map((p) => p.id === projectId ? fn(p) : p) }));
    persist();
  };
  const mutateBoard = (projectId, boardId, fn) => mutateProject(projectId, (p) => ({ ...p, boards: p.boards.map((b) => b.id === boardId ? fn(b) : b) }));
  return {
    userId: null,
    syncing: false,
    loaded: false,
    ...EMPTY,
    hydrate: (userId) => {
      if (unsubMain) {
        try {
          unsubMain();
        } catch {
        }
        unsubMain = null;
      }
      if (unsubHabits) {
        try {
          unsubHabits();
        } catch {
        }
        unsubHabits = null;
      }
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      if (!userId || typeof window === "undefined") {
        set({ userId: null, syncing: false, loaded: false, ...EMPTY });
        return;
      }
      set({ userId, syncing: true, loaded: false, ...EMPTY });
      unsubMain = onSnapshot(
        userDoc(userId),
        (snap) => {
          if (skipNextSnapshot) {
            skipNextSnapshot = false;
            set({ syncing: false, loaded: true });
            return;
          }
          const d = snap.data();
          if (d?.habits && Array.isArray(d.habits) && d.habits.length) {
            d.habits.forEach((h) => writeHabit(userId, h));
            setDoc(userDoc(userId), { habits: [] }, { merge: true }).catch(() => {
            });
          }
          set({
            tasks: d?.tasks ?? [],
            events: d?.events ?? [],
            notes: d?.notes ?? "",
            projects: d?.projects ?? [],
            settings: d?.settings ?? {},
            syncing: false,
            loaded: true
          });
          window.dispatchEvent(new Event("bitos:settings-loaded"));
        },
        (err) => {
          console.error("[bitos] firestore subscribe failed", err);
          set({ syncing: false, loaded: true });
        }
      );
      unsubHabits = onSnapshot(
        habitsCol(userId),
        (snap) => {
          const habits = snap.docs.map((d) => d.data()).filter((h) => h && h.id).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
          set({ habits });
        },
        (err) => console.error("[bitos] habits subscribe failed", err)
      );
    },
    addTask: (t) => {
      const task = { id: crypto.randomUUID(), createdAt: Date.now(), status: t.status ?? "todo", ...t };
      set((s) => ({ tasks: [task, ...s.tasks] }));
      persist();
      return task;
    },
    updateTask: (id, patch) => {
      set((s) => ({ tasks: s.tasks.map((x) => x.id === id ? { ...x, ...patch } : x) }));
      persist();
    },
    deleteTask: (id) => {
      set((s) => ({ tasks: s.tasks.filter((x) => x.id !== id) }));
      persist();
    },
    toggleTask: (id) => {
      set((s) => ({
        tasks: s.tasks.map((x) => {
          if (x.id !== id) return x;
          const done = x.status !== "done";
          return { ...x, status: done ? "done" : "todo", completedAt: done ? Date.now() : void 0 };
        })
      }));
      persist();
    },
    addHabit: (name, color) => {
      const habit = { id: crypto.randomUUID(), name: name.trim() || "untitled", color, createdAt: Date.now(), history: {} };
      set((s) => ({ habits: [...s.habits, habit] }));
      const uid = get().userId;
      if (uid) writeHabit(uid, habit);
      return habit;
    },
    deleteHabit: (id) => {
      set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }));
      const uid = get().userId;
      if (uid) removeHabit(uid, id);
    },
    toggleHabitDay: (id, isoDate) => {
      let updated;
      set((s) => ({
        habits: s.habits.map((h) => {
          if (h.id !== id) return h;
          updated = { ...h, history: { ...h.history, [isoDate]: !h.history[isoDate] } };
          return updated;
        })
      }));
      const uid = get().userId;
      if (uid && updated) writeHabit(uid, updated);
    },
    addEvent: (e) => {
      const ev = { id: crypto.randomUUID(), ...e };
      set((s) => ({ events: [...s.events, ev] }));
      persist();
      return ev;
    },
    deleteEvent: (id) => {
      set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
      persist();
    },
    setNotes: (md) => {
      set({ notes: md });
      persist();
    },
    saveSettings: (s) => {
      set((st) => ({ settings: { ...st.settings, ...s } }));
      persist();
    },
    addProject: (p) => {
      const project = { id: crypto.randomUUID(), createdAt: Date.now(), boards: [defaultBoard()], ...p };
      set((s) => ({ projects: [project, ...s.projects] }));
      persist();
      return project;
    },
    updateProject: (id, patch) => mutateProject(id, (p) => ({ ...p, ...patch })),
    deleteProject: (id) => {
      set((s) => ({ projects: s.projects.filter((p) => p.id !== id) }));
      persist();
    },
    addBoard: (projectId, title) => {
      const board = { ...defaultBoard(), title: title.trim() || "board" };
      mutateProject(projectId, (p) => ({ ...p, boards: [...p.boards, board] }));
      return board;
    },
    deleteBoard: (projectId, boardId) => mutateProject(projectId, (p) => ({ ...p, boards: p.boards.filter((b) => b.id !== boardId) })),
    addColumn: (projectId, boardId, title) => mutateBoard(projectId, boardId, (b) => ({
      ...b,
      columns: [...b.columns, { id: crypto.randomUUID(), title: title.trim() || "column", cardIds: [] }]
    })),
    renameColumn: (projectId, boardId, columnId, title) => mutateBoard(projectId, boardId, (b) => ({
      ...b,
      columns: b.columns.map((c) => c.id === columnId ? { ...c, title } : c)
    })),
    deleteColumn: (projectId, boardId, columnId) => mutateBoard(projectId, boardId, (b) => {
      const col = b.columns.find((c) => c.id === columnId);
      const cards = { ...b.cards };
      col?.cardIds.forEach((id) => delete cards[id]);
      return { ...b, columns: b.columns.filter((c) => c.id !== columnId), cards };
    }),
    addCard: (projectId, boardId, columnId, title) => mutateBoard(projectId, boardId, (b) => {
      const card = { id: crypto.randomUUID(), title: title.trim() || "card" };
      return {
        ...b,
        cards: { ...b.cards, [card.id]: card },
        columns: b.columns.map((c) => c.id === columnId ? { ...c, cardIds: [...c.cardIds, card.id] } : c)
      };
    }),
    updateCard: (projectId, boardId, cardId, patch) => mutateBoard(projectId, boardId, (b) => ({ ...b, cards: { ...b.cards, [cardId]: { ...b.cards[cardId], ...patch } } })),
    deleteCard: (projectId, boardId, cardId) => mutateBoard(projectId, boardId, (b) => {
      const cards = { ...b.cards };
      delete cards[cardId];
      return { ...b, cards, columns: b.columns.map((c) => ({ ...c, cardIds: c.cardIds.filter((x) => x !== cardId) })) };
    }),
    moveCard: (projectId, boardId, cardId, toColumnId, toIndex) => mutateBoard(projectId, boardId, (b) => {
      const columns = b.columns.map((c) => ({ ...c, cardIds: c.cardIds.filter((id) => id !== cardId) }));
      const target = columns.find((c) => c.id === toColumnId);
      if (target) {
        const next = [...target.cardIds];
        next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, cardId);
        target.cardIds = next;
      }
      return { ...b, columns };
    }),
    moveColumn: (projectId, boardId, columnId, toIndex) => mutateBoard(projectId, boardId, (b) => {
      const cols = b.columns.filter((c) => c.id !== columnId);
      const col = b.columns.find((c) => c.id === columnId);
      if (!col) return b;
      cols.splice(Math.max(0, Math.min(toIndex, cols.length)), 0, col);
      return { ...b, columns: cols };
    })
  };
});
function defaultBoard() {
  return {
    id: crypto.randomUUID(),
    title: "main",
    columns: [
      { id: crypto.randomUUID(), title: "Todo", cardIds: [] },
      { id: crypto.randomUUID(), title: "In Progress", cardIds: [] },
      { id: crypto.randomUUID(), title: "Done", cardIds: [] }
    ],
    cards: {}
  };
}
function toISODate(d = /* @__PURE__ */ new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function startOfToday() {
  const d = /* @__PURE__ */ new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function visibleTasks(all) {
  const cutoff = startOfToday();
  return all.filter((t) => t.status !== "done" || (t.completedAt ?? 0) >= cutoff);
}
function habitStreak(h) {
  let streak = 0;
  const today = /* @__PURE__ */ new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (h.history[toISODate(d)]) streak++;
    else break;
  }
  return streak;
}
function habitWeek(h) {
  const out = [];
  const today = /* @__PURE__ */ new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(!!h.history[toISODate(d)]);
  }
  return out;
}
const PRIORITY_META = {
  high: { label: "HIGH", tone: "bg-destructive text-destructive-foreground", ring: "ring-destructive/40" },
  medium: { label: "MED", tone: "bg-accent text-accent-foreground", ring: "ring-accent/40" },
  low: { label: "LOW", tone: "bg-primary/80 text-primary-foreground", ring: "ring-primary/40" },
  na: { label: "N/A", tone: "bg-muted text-foreground/70", ring: "ring-border" }
};
const THEMES = [
  { id: "light", label: "Light", swatch: ["#f7f5ee", "#6d4cf2", "#f4a261"] },
  { id: "dark", label: "Dark", swatch: ["#1a1530", "#b89aff", "#f4a261"] },
  { id: "retro", label: "Windows 95", swatch: ["#008080", "#c0c0c0", "#000080"] },
  { id: "retromac", label: "Retro Mac", swatch: ["#dedede", "#7a7a7a", "#3b3b3b"] },
  { id: "cyber", label: "Cyberpunk", swatch: ["#1a0b2e", "#ff2a9d", "#00f0ff"] },
  { id: "hacker", label: "Hacker", swatch: ["#0a1a0a", "#39ff14", "#80ff80"] },
  { id: "cozy", label: "Cozy", swatch: ["#efe2cf", "#8b5a3c", "#d99a5b"] },
  { id: "sakura", label: "Sakura", swatch: ["#fde7ef", "#ff6b9d", "#ffc1d6"] },
  { id: "midnight", label: "Midnight", swatch: ["#15082b", "#a064ff", "#ff7ad9"] }
];
const WALLPAPERS = [
  { id: "none", label: "None" },
  { id: "aurora", label: "Aurora" },
  { id: "grid", label: "Grid" },
  { id: "stars", label: "Stars" },
  { id: "scanlines", label: "Scanlines" },
  { id: "mesh", label: "Mesh" }
];
const ThemeContext = createContext(null);
const THEME_CLASSES = ["dark", "theme-retro", "theme-retromac", "theme-cyber", "theme-hacker", "theme-cozy", "theme-sakura", "theme-midnight"];
const DEFAULT_CUSTOM = {
  radius: 12,
  blur: 8,
  density: "comfy",
  fontDisplay: "VT323",
  wallpaper: "aurora",
  opacity: 92,
  accent: null
};
function applyTheme(resolved) {
  const root = document.documentElement;
  THEME_CLASSES.forEach((c) => root.classList.remove(c));
  if (resolved === "dark") root.classList.add("dark");
  else if (resolved !== "light") root.classList.add(`theme-${resolved}`);
}
function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("dark");
  const [custom, setCustomState] = useState(DEFAULT_CUSTOM);
  const hydrated = useRef(false);
  useEffect(() => {
    const saved = localStorage.getItem("bitos-theme");
    if (saved && saved !== "system") setThemeState(saved);
    const c = localStorage.getItem("bitos-custom");
    if (c) {
      try {
        setCustomState((prev) => ({ ...prev, ...JSON.parse(c) }));
      } catch {
      }
    }
    hydrated.current = true;
  }, []);
  useEffect(() => {
    const apply = () => {
      const s = useBitStore.getState().settings;
      if (s?.theme && s.theme !== "system") setThemeState(s.theme);
      if (s?.custom) setCustomState((prev) => ({ ...prev, ...s.custom }));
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
  }, [resolved, custom]);
  const setTheme = (t) => {
    setThemeState(t);
    localStorage.setItem("bitos-theme", t);
    if (useBitStore.getState().userId) useBitStore.getState().saveSettings({ theme: t });
  };
  const setCustom = (c) => {
    setCustomState((prev) => {
      const next = { ...prev, ...c };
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
    () => ({ theme, resolved, setTheme, custom, setCustom, reset }),
    [theme, resolved, custom]
  );
  return /* @__PURE__ */ jsx(ThemeContext.Provider, { value, children });
}
function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
const SESSION_KEY = "bitos.session";
const REMEMBER_KEY = "bitos.remember";
function toBitUser(u) {
  return {
    id: u.uid,
    email: u.email ?? "",
    displayName: u.displayName || (u.email?.split("@")[0] ?? "operator"),
    avatar: u.photoURL ?? void 0,
    createdAt: u.metadata.creationTime ? new Date(u.metadata.creationTime).getTime() : Date.now()
  };
}
function cacheUser(u) {
  if (typeof window === "undefined") return;
  const remember = localStorage.getItem(REMEMBER_KEY) === "1";
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (u) {
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(u));
  }
  window.dispatchEvent(new Event("bitos:auth"));
}
function getSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
async function applyPersistence(remember) {
  if (typeof window === "undefined") return;
  localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  try {
    await setPersistence(getFbAuth(), remember ? browserLocalPersistence : browserSessionPersistence);
  } catch {
  }
}
async function signUp(email, password, displayName, remember = true) {
  email = email.trim().toLowerCase();
  if (!email || !password) throw new Error("Email and password required");
  if (password.length < 6) throw new Error("Password must be at least 6 characters");
  await applyPersistence(remember);
  try {
    const cred = await createUserWithEmailAndPassword(getFbAuth(), email, password);
    if (displayName?.trim()) {
      try {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      } catch {
      }
    }
    const u = toBitUser({ ...cred.user, displayName: displayName?.trim() || cred.user.displayName });
    cacheUser(u);
    return u;
  } catch (e) {
    throw new Error(prettyAuthError(e?.code) || e?.message || "Sign up failed");
  }
}
async function signIn(email, password, remember = true) {
  email = email.trim().toLowerCase();
  await applyPersistence(remember);
  try {
    const cred = await signInWithEmailAndPassword(getFbAuth(), email, password);
    const u = toBitUser(cred.user);
    cacheUser(u);
    return u;
  } catch (e) {
    throw new Error(prettyAuthError(e?.code) || e?.message || "Sign in failed");
  }
}
async function signOut() {
  try {
    await signOut$1(getFbAuth());
  } catch {
  }
  cacheUser(null);
}
function onAuthChange(cb) {
  if (typeof window === "undefined") return () => {
  };
  const sync = () => cb(getSession());
  window.addEventListener("bitos:auth", sync);
  window.addEventListener("storage", sync);
  const unsub = onAuthStateChanged(getFbAuth(), (u) => {
    const mapped = u ? toBitUser(u) : null;
    cacheUser(mapped);
    cb(mapped);
  });
  return () => {
    window.removeEventListener("bitos:auth", sync);
    window.removeEventListener("storage", sync);
    try {
      unsub();
    } catch {
    }
  };
}
function prettyAuthError(code) {
  switch (code) {
    case "auth/invalid-email":
      return "Invalid email";
    case "auth/email-already-in-use":
      return "Email already registered";
    case "auth/weak-password":
      return "Password too weak (min 6 chars)";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password";
    case "auth/network-request-failed":
      return "Network error — check connection";
    case "auth/too-many-requests":
      return "Too many attempts — try again later";
    default:
      return null;
  }
}
const AuthContext = createContext(null);
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const initial = getSession();
    setUser(initial);
    useBitStore.getState().hydrate(initial?.id ?? null);
    setLoading(false);
    return onAuthChange((u) => {
      setUser(u);
      useBitStore.getState().hydrate(u?.id ?? null);
    });
  }, []);
  return /* @__PURE__ */ jsx(
    AuthContext.Provider,
    {
      value: {
        user,
        loading,
        signIn,
        signUp,
        signOut
      },
      children
    }
  );
}
function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
function WallpaperBackground() {
  const { custom } = useTheme();
  const w = custom.wallpaper;
  return /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 -z-10 pointer-events-none overflow-hidden", children: [
    w === "aurora" && /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-aurora" }),
    w === "grid" && /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-grid" }),
    w === "stars" && /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-stars" }),
    w === "scanlines" && /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-scanlines" }),
    w === "mesh" && /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-mesh" })
  ] });
}
function NotFoundComponent() {
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-screen items-center justify-center p-6", children: /* @__PURE__ */ jsxs("div", { className: "bitos-window max-w-md w-full", children: [
    /* @__PURE__ */ jsx("div", { className: "bitos-titlebar", children: /* @__PURE__ */ jsx("span", { children: "error.404" }) }),
    /* @__PURE__ */ jsxs("div", { className: "p-6 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "font-display text-6xl text-primary", children: "404" }),
      /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm opacity-70", children: "That sector of the universe does not exist." }),
      /* @__PURE__ */ jsx(Link, { to: "/", className: "bitos-btn mt-4 inline-flex", children: "return home" })
    ] })
  ] }) });
}
function ErrorComponent({ error, reset }) {
  const router2 = useRouter();
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-screen items-center justify-center p-6", children: /* @__PURE__ */ jsxs("div", { className: "bitos-window max-w-md w-full", children: [
    /* @__PURE__ */ jsx("div", { className: "bitos-titlebar", children: /* @__PURE__ */ jsx("span", { children: "fatal.exception" }) }),
    /* @__PURE__ */ jsxs("div", { className: "p-6", children: [
      /* @__PURE__ */ jsx("p", { className: "font-mono text-sm opacity-80", children: error.message }),
      /* @__PURE__ */ jsxs("div", { className: "mt-4 flex gap-2", children: [
        /* @__PURE__ */ jsx("button", { className: "bitos-btn", onClick: () => {
          router2.invalidate();
          reset();
        }, children: "retry" }),
        /* @__PURE__ */ jsx("a", { className: "bitos-btn", href: "/", children: "home" })
      ] })
    ] })
  ] }) });
}
const Route$c = createRootRouteWithContext()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "BitOS, a personal project brw" },
      { name: "description", content: "This is my personal app. Nothing much to see at all" },
      { name: "theme-color", content: "#1a0b2e" },
      { property: "og:title", content: "BitOS, a personal project brw" },
      { property: "og:description", content: "This is my personal app. Nothing much to see at all" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "BitOS, a personal project brw" },
      { name: "twitter:description", content: "This is my personal app. Nothing much to see at all" },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b66f181b-eb78-4b83-8c07-bd566c2dcf31/id-preview-86ef6617--f9f5f57b-36d1-4bac-9c48-7e70b027bf5d.lovable.app-1779422508579.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b66f181b-eb78-4b83-8c07-bd566c2dcf31/id-preview-86ef6617--f9f5f57b-36d1-4bac-9c48-7e70b027bf5d.lovable.app-1779422508579.png" }
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=VT323&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" }
    ]
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent
});
function RootShell({ children }) {
  return /* @__PURE__ */ jsxs("html", { lang: "en", children: [
    /* @__PURE__ */ jsx("head", { children: /* @__PURE__ */ jsx(HeadContent, {}) }),
    /* @__PURE__ */ jsxs("body", { children: [
      children,
      /* @__PURE__ */ jsx(Scripts, {})
    ] })
  ] });
}
function RootComponent() {
  const { queryClient } = Route$c.useRouteContext();
  if (typeof window !== "undefined") {
    import("./native-Crd-9El-.js").then((m) => m.initNative()).catch(() => {
    });
  }
  return /* @__PURE__ */ jsx(QueryClientProvider, { client: queryClient, children: /* @__PURE__ */ jsx(ThemeProvider, { children: /* @__PURE__ */ jsxs(AuthProvider, { children: [
    /* @__PURE__ */ jsx(WallpaperBackground, {}),
    /* @__PURE__ */ jsx(Outlet, {})
  ] }) }) });
}
const $$splitComponentImporter$b = () => import("./sudo-CYznnTb2.js");
const Route$b = createFileRoute("/sudo")({
  beforeLoad: () => {
    if (typeof window !== "undefined" && getSession()) throw redirect({
      to: "/"
    });
  },
  component: lazyRouteComponent($$splitComponentImporter$b, "component"),
  head: () => ({
    meta: [{
      title: "sudo — BitOS"
    }]
  })
});
const $$splitComponentImporter$a = () => import("./login-GA_WR-HA.js");
const Route$a = createFileRoute("/login")({
  beforeLoad: () => {
    if (typeof window !== "undefined" && getSession()) throw redirect({
      to: "/"
    });
  },
  component: lazyRouteComponent($$splitComponentImporter$a, "component"),
  head: () => ({
    meta: [{
      title: "Login — BitOS"
    }]
  })
});
const $$splitComponentImporter$9 = () => import("./_authenticated-rgwPEsU5.js");
const Route$9 = createFileRoute("/_authenticated")({
  beforeLoad: ({
    location
  }) => {
    if (typeof window === "undefined") return;
    if (!getSession()) {
      throw redirect({
        to: "/login",
        search: {
          redirect: location.href
        }
      });
    }
  },
  component: lazyRouteComponent($$splitComponentImporter$9, "component")
});
const $$splitComponentImporter$8 = () => import("./index-MFyB9UYX.js");
const Route$8 = createFileRoute("/_authenticated/")({
  component: lazyRouteComponent($$splitComponentImporter$8, "component"),
  head: () => ({
    meta: [{
      title: "Dashboard — BitOS"
    }]
  })
});
const $$splitComponentImporter$7 = () => import("./syllabus-C5oWzqHp.js");
const Route$7 = createFileRoute("/_authenticated/syllabus")({
  component: lazyRouteComponent($$splitComponentImporter$7, "component"),
  head: () => ({
    meta: [{
      title: "Syllabus — BitOS"
    }]
  })
});
const $$splitComponentImporter$6 = () => import("./settings-BJWH38bj.js");
const Route$6 = createFileRoute("/_authenticated/settings")({
  component: lazyRouteComponent($$splitComponentImporter$6, "component"),
  head: () => ({
    meta: [{
      title: "Settings — BitOS"
    }]
  })
});
const $$splitComponentImporter$5 = () => import("./reminders-DsF9gF4B.js");
const Route$5 = createFileRoute("/_authenticated/reminders")({
  component: lazyRouteComponent($$splitComponentImporter$5, "component"),
  head: () => ({
    meta: [{
      title: "Reminders — BitOS"
    }]
  })
});
const $$splitComponentImporter$4 = () => import("./projects-wv8nJvqD.js");
const Route$4 = createFileRoute("/_authenticated/projects")({
  component: lazyRouteComponent($$splitComponentImporter$4, "component"),
  head: () => ({
    meta: [{
      title: "Projects — BitOS"
    }]
  }),
  validateSearch: (s) => ({
    project: typeof s.project === "string" ? s.project : void 0,
    board: typeof s.board === "string" ? s.board : void 0
  })
});
const $$splitComponentImporter$3 = () => import("./planner-BdoY0F64.js");
const Route$3 = createFileRoute("/_authenticated/planner")({
  component: lazyRouteComponent($$splitComponentImporter$3, "component"),
  head: () => ({
    meta: [{
      title: "Planner — BitOS"
    }]
  })
});
const $$splitComponentImporter$2 = () => import("./inspiration-Dohap1XK.js");
const Route$2 = createFileRoute("/_authenticated/inspiration")({
  component: lazyRouteComponent($$splitComponentImporter$2, "component"),
  head: () => ({
    meta: [{
      title: "Inspiration — BitOS"
    }]
  })
});
const $$splitComponentImporter$1 = () => import("./habits-CkqUMv3h.js");
const Route$1 = createFileRoute("/_authenticated/habits")({
  component: lazyRouteComponent($$splitComponentImporter$1, "component"),
  head: () => ({
    meta: [{
      title: "Habits — BitOS"
    }]
  })
});
const $$splitComponentImporter = () => import("./code-9djbQ3oW.js");
const Route = createFileRoute("/_authenticated/code")({
  component: lazyRouteComponent($$splitComponentImporter, "component"),
  head: () => ({
    meta: [{
      title: "Code — BitOS"
    }]
  })
});
const SudoRoute = Route$b.update({
  id: "/sudo",
  path: "/sudo",
  getParentRoute: () => Route$c
});
const LoginRoute = Route$a.update({
  id: "/login",
  path: "/login",
  getParentRoute: () => Route$c
});
const AuthenticatedRoute = Route$9.update({
  id: "/_authenticated",
  getParentRoute: () => Route$c
});
const AuthenticatedIndexRoute = Route$8.update({
  id: "/",
  path: "/",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedSyllabusRoute = Route$7.update({
  id: "/syllabus",
  path: "/syllabus",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedSettingsRoute = Route$6.update({
  id: "/settings",
  path: "/settings",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedRemindersRoute = Route$5.update({
  id: "/reminders",
  path: "/reminders",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedProjectsRoute = Route$4.update({
  id: "/projects",
  path: "/projects",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedPlannerRoute = Route$3.update({
  id: "/planner",
  path: "/planner",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedInspirationRoute = Route$2.update({
  id: "/inspiration",
  path: "/inspiration",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedHabitsRoute = Route$1.update({
  id: "/habits",
  path: "/habits",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedCodeRoute = Route.update({
  id: "/code",
  path: "/code",
  getParentRoute: () => AuthenticatedRoute
});
const AuthenticatedRouteChildren = {
  AuthenticatedCodeRoute,
  AuthenticatedHabitsRoute,
  AuthenticatedInspirationRoute,
  AuthenticatedPlannerRoute,
  AuthenticatedProjectsRoute,
  AuthenticatedRemindersRoute,
  AuthenticatedSettingsRoute,
  AuthenticatedSyllabusRoute,
  AuthenticatedIndexRoute
};
const AuthenticatedRouteWithChildren = AuthenticatedRoute._addFileChildren(
  AuthenticatedRouteChildren
);
const rootRouteChildren = {
  AuthenticatedRoute: AuthenticatedRouteWithChildren,
  LoginRoute,
  SudoRoute
};
const routeTree = Route$c._addFileChildren(rootRouteChildren)._addFileTypes();
const getRouter = () => {
  const queryClient = new QueryClient();
  const router2 = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0
  });
  return router2;
};
const router = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  getRouter
}, Symbol.toStringTag, { value: "Module" }));
export {
  PRIORITY_META as P,
  Route$4 as R,
  THEMES as T,
  WALLPAPERS as W,
  useBitStore as a,
  useTheme as b,
  habitWeek as c,
  getFbDb as g,
  habitStreak as h,
  router as r,
  toISODate as t,
  useAuth as u,
  visibleTasks as v
};
