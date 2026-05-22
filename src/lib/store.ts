/**
 * BitOS shared data store — Firestore-backed, real-time per user.
 * users/{uid} holds {tasks, habits, events, notes, settings, projects}.
 */
import { create } from "zustand";
import {
  collection, deleteDoc, doc, onSnapshot, setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFbDb } from "./firebase";

export type Priority = "low" | "medium" | "high" | "na";
export type TaskStatus = "todo" | "in_progress" | "review" | "done";

export type Task = {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: Priority;
  category?: string;
  status: TaskStatus;
  createdAt: number;
  completedAt?: number;
};

export type Habit = {
  id: string;
  name: string;
  color?: string;
  createdAt: number;
  history: Record<string, boolean>;
};

export type PlannerEvent = {
  id: string;
  title: string;
  date: string;
  time?: string;
  tag?: string;
};

export type KanbanCard = {
  id: string;
  title: string;
  description?: string;
  priority?: Priority;
};

export type KanbanColumn = {
  id: string;
  title: string;
  cardIds: string[];
};

export type KanbanBoard = {
  id: string;
  title: string;
  columns: KanbanColumn[];
  cards: Record<string, KanbanCard>;
};

export type Project = {
  id: string;
  title: string;
  description?: string;
  color?: string;
  createdAt: number;
  boards: KanbanBoard[];
};

export type BitSettings = {
  theme?: string;
  custom?: any;
};

type Data = {
  tasks: Task[];
  habits: Habit[];
  events: PlannerEvent[];
  notes: string;
  projects: Project[];
  settings: BitSettings;
};

type State = Data & {
  userId: string | null;
  syncing: boolean;
  loaded: boolean;
  hydrate: (userId: string | null) => void;

  addTask: (t: Omit<Task, "id" | "createdAt" | "status"> & { status?: TaskStatus }) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;

  addHabit: (name: string, color?: string) => Habit;
  deleteHabit: (id: string) => void;
  toggleHabitDay: (id: string, isoDate: string) => void;

  addEvent: (e: Omit<PlannerEvent, "id">) => PlannerEvent;
  deleteEvent: (id: string) => void;

  setNotes: (md: string) => void;

  saveSettings: (s: BitSettings) => void;

  // projects / kanban
  addProject: (p: Omit<Project, "id" | "createdAt" | "boards">) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addBoard: (projectId: string, title: string) => KanbanBoard | null;
  deleteBoard: (projectId: string, boardId: string) => void;
  addColumn: (projectId: string, boardId: string, title: string) => void;
  renameColumn: (projectId: string, boardId: string, columnId: string, title: string) => void;
  deleteColumn: (projectId: string, boardId: string, columnId: string) => void;
  addCard: (projectId: string, boardId: string, columnId: string, title: string) => void;
  updateCard: (projectId: string, boardId: string, cardId: string, patch: Partial<KanbanCard>) => void;
  deleteCard: (projectId: string, boardId: string, cardId: string) => void;
  moveCard: (projectId: string, boardId: string, cardId: string, toColumnId: string, toIndex: number) => void;
  moveColumn: (projectId: string, boardId: string, columnId: string, toIndex: number) => void;
};

const EMPTY: Data = { tasks: [], habits: [], events: [], notes: "", projects: [], settings: {} };

let unsubMain: Unsubscribe | null = null;
let unsubHabits: Unsubscribe | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let skipNextSnapshot = false;

function userDoc(uid: string) { return doc(getFbDb(), "users", uid); }
function habitsCol(uid: string) { return collection(getFbDb(), "users", uid, "habits"); }
function habitDoc(uid: string, hid: string) { return doc(getFbDb(), "users", uid, "habits", hid); }

/** Persist a single habit doc immediately (no debounce). */
function writeHabit(uid: string, h: Habit) {
  setDoc(habitDoc(uid, h.id), { ...h, updatedAt: Date.now() }, { merge: true })
    .catch((e) => console.error("[bitos] habit save failed", e));
}
function removeHabit(uid: string, id: string) {
  deleteDoc(habitDoc(uid, id)).catch((e) => console.error("[bitos] habit delete failed", e));
}

function scheduleSave(uid: string, data: Omit<Data, "habits">) {
  if (typeof window === "undefined") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    skipNextSnapshot = true;
    setDoc(userDoc(uid), { ...data, updatedAt: Date.now() }, { merge: true }).catch((e) =>
      console.error("[bitos] firestore save failed", e),
    );
  }, 250);
}

export const useBitStore = create<State>((set, get) => {
  const persist = () => {
    const s = get();
    if (!s.userId) return;
    scheduleSave(s.userId, {
      tasks: s.tasks, events: s.events,
      notes: s.notes, projects: s.projects, settings: s.settings,
    });
  };

  const mutateProject = (projectId: string, fn: (p: Project) => Project) => {
    set((s) => ({ projects: s.projects.map((p) => (p.id === projectId ? fn(p) : p)) }));
    persist();
  };
  const mutateBoard = (projectId: string, boardId: string, fn: (b: KanbanBoard) => KanbanBoard) =>
    mutateProject(projectId, (p) => ({ ...p, boards: p.boards.map((b) => (b.id === boardId ? fn(b) : b)) }));

  return {
    userId: null,
    syncing: false,
    loaded: false,
    ...EMPTY,

    hydrate: (userId) => {
      if (unsubMain) { try { unsubMain(); } catch {} unsubMain = null; }
      if (unsubHabits) { try { unsubHabits(); } catch {} unsubHabits = null; }
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      if (!userId || typeof window === "undefined") {
        set({ userId: null, syncing: false, loaded: false, ...EMPTY });
        return;
      }
      set({ userId, syncing: true, loaded: false, ...EMPTY });
      unsubMain = onSnapshot(
        userDoc(userId),
        (snap) => {
          if (skipNextSnapshot) { skipNextSnapshot = false; set({ syncing: false, loaded: true }); return; }
          const d = snap.data() as Partial<Data> | undefined;
          // One-time migration: move legacy habits[] field into subcollection.
          if (d?.habits && Array.isArray(d.habits) && d.habits.length) {
            d.habits.forEach((h) => writeHabit(userId, h));
            setDoc(userDoc(userId), { habits: [] }, { merge: true }).catch(() => {});
          }
          set({
            tasks: d?.tasks ?? [],
            events: d?.events ?? [],
            notes: d?.notes ?? "",
            projects: d?.projects ?? [],
            settings: d?.settings ?? {},
            syncing: false,
            loaded: true,
          });
          window.dispatchEvent(new Event("bitos:settings-loaded"));
        },
        (err) => { console.error("[bitos] firestore subscribe failed", err); set({ syncing: false, loaded: true }); },
      );
      unsubHabits = onSnapshot(
        habitsCol(userId),
        (snap) => {
          const habits: Habit[] = snap.docs.map((d) => d.data() as Habit)
            .filter((h) => h && h.id)
            .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
          set({ habits });
        },
        (err) => console.error("[bitos] habits subscribe failed", err),
      );
    },

    addTask: (t) => {
      const task: Task = { id: crypto.randomUUID(), createdAt: Date.now(), status: t.status ?? "todo", ...t };
      set((s) => ({ tasks: [task, ...s.tasks] })); persist(); return task;
    },
    updateTask: (id, patch) => {
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)) })); persist();
    },
    deleteTask: (id) => { set((s) => ({ tasks: s.tasks.filter((x) => x.id !== id) })); persist(); },
    toggleTask: (id) => {
      set((s) => ({
        tasks: s.tasks.map((x) => {
          if (x.id !== id) return x;
          const done = x.status !== "done";
          return { ...x, status: done ? "done" : "todo", completedAt: done ? Date.now() : undefined };
        }),
      }));
      persist();
    },

    addHabit: (name, color) => {
      const habit: Habit = { id: crypto.randomUUID(), name: name.trim() || "untitled", color, createdAt: Date.now(), history: {} };
      set((s) => ({ habits: [...s.habits, habit] }));
      const uid = get().userId; if (uid) writeHabit(uid, habit);
      return habit;
    },
    deleteHabit: (id) => {
      set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }));
      const uid = get().userId; if (uid) removeHabit(uid, id);
    },
    toggleHabitDay: (id, isoDate) => {
      let updated: Habit | undefined;
      set((s) => ({
        habits: s.habits.map((h) => {
          if (h.id !== id) return h;
          updated = { ...h, history: { ...h.history, [isoDate]: !h.history[isoDate] } };
          return updated;
        }),
      }));
      const uid = get().userId; if (uid && updated) writeHabit(uid, updated);
    },

    addEvent: (e) => {
      const ev: PlannerEvent = { id: crypto.randomUUID(), ...e };
      set((s) => ({ events: [...s.events, ev] })); persist(); return ev;
    },
    deleteEvent: (id) => { set((s) => ({ events: s.events.filter((e) => e.id !== id) })); persist(); },

    setNotes: (md) => { set({ notes: md }); persist(); },

    saveSettings: (s) => { set((st) => ({ settings: { ...st.settings, ...s } })); persist(); },

    addProject: (p) => {
      const project: Project = { id: crypto.randomUUID(), createdAt: Date.now(), boards: [defaultBoard()], ...p };
      set((s) => ({ projects: [project, ...s.projects] })); persist(); return project;
    },
    updateProject: (id, patch) => mutateProject(id, (p) => ({ ...p, ...patch })),
    deleteProject: (id) => { set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })); persist(); },

    addBoard: (projectId, title) => {
      const board = { ...defaultBoard(), title: title.trim() || "board" };
      mutateProject(projectId, (p) => ({ ...p, boards: [...p.boards, board] }));
      return board;
    },
    deleteBoard: (projectId, boardId) =>
      mutateProject(projectId, (p) => ({ ...p, boards: p.boards.filter((b) => b.id !== boardId) })),

    addColumn: (projectId, boardId, title) =>
      mutateBoard(projectId, boardId, (b) => ({
        ...b,
        columns: [...b.columns, { id: crypto.randomUUID(), title: title.trim() || "column", cardIds: [] }],
      })),
    renameColumn: (projectId, boardId, columnId, title) =>
      mutateBoard(projectId, boardId, (b) => ({
        ...b,
        columns: b.columns.map((c) => (c.id === columnId ? { ...c, title } : c)),
      })),
    deleteColumn: (projectId, boardId, columnId) =>
      mutateBoard(projectId, boardId, (b) => {
        const col = b.columns.find((c) => c.id === columnId);
        const cards = { ...b.cards };
        col?.cardIds.forEach((id) => delete cards[id]);
        return { ...b, columns: b.columns.filter((c) => c.id !== columnId), cards };
      }),

    addCard: (projectId, boardId, columnId, title) =>
      mutateBoard(projectId, boardId, (b) => {
        const card: KanbanCard = { id: crypto.randomUUID(), title: title.trim() || "card" };
        return {
          ...b,
          cards: { ...b.cards, [card.id]: card },
          columns: b.columns.map((c) => (c.id === columnId ? { ...c, cardIds: [...c.cardIds, card.id] } : c)),
        };
      }),
    updateCard: (projectId, boardId, cardId, patch) =>
      mutateBoard(projectId, boardId, (b) => ({ ...b, cards: { ...b.cards, [cardId]: { ...b.cards[cardId], ...patch } } })),
    deleteCard: (projectId, boardId, cardId) =>
      mutateBoard(projectId, boardId, (b) => {
        const cards = { ...b.cards }; delete cards[cardId];
        return { ...b, cards, columns: b.columns.map((c) => ({ ...c, cardIds: c.cardIds.filter((x) => x !== cardId) })) };
      }),

    moveCard: (projectId, boardId, cardId, toColumnId, toIndex) =>
      mutateBoard(projectId, boardId, (b) => {
        const columns = b.columns.map((c) => ({ ...c, cardIds: c.cardIds.filter((id) => id !== cardId) }));
        const target = columns.find((c) => c.id === toColumnId);
        if (target) {
          const next = [...target.cardIds];
          next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, cardId);
          target.cardIds = next;
        }
        return { ...b, columns };
      }),
    moveColumn: (projectId, boardId, columnId, toIndex) =>
      mutateBoard(projectId, boardId, (b) => {
        const cols = b.columns.filter((c) => c.id !== columnId);
        const col = b.columns.find((c) => c.id === columnId);
        if (!col) return b;
        cols.splice(Math.max(0, Math.min(toIndex, cols.length)), 0, col);
        return { ...b, columns: cols };
      }),
  };
});

function defaultBoard(): KanbanBoard {
  return {
    id: crypto.randomUUID(),
    title: "main",
    columns: [
      { id: crypto.randomUUID(), title: "Todo",        cardIds: [] },
      { id: crypto.randomUUID(), title: "In Progress", cardIds: [] },
      { id: crypto.randomUUID(), title: "Done",        cardIds: [] },
    ],
    cards: {},
  };
}

// ---------- helpers ----------
export function toISODate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfToday(): number {
  const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime();
}

/** Tasks visible in widgets/planner — completed tasks linger until next day. */
export function visibleTasks(all: Task[]): Task[] {
  const cutoff = startOfToday();
  return all.filter((t) => t.status !== "done" || (t.completedAt ?? 0) >= cutoff);
}

export function habitStreak(h: Habit): number {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (h.history[toISODate(d)]) streak++;
    else break;
  }
  return streak;
}

export function habitWeek(h: Habit): boolean[] {
  const out: boolean[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(!!h.history[toISODate(d)]);
  }
  return out;
}

export const PRIORITY_META: Record<Priority, { label: string; tone: string; ring: string }> = {
  high:   { label: "HIGH",   tone: "bg-destructive text-destructive-foreground",      ring: "ring-destructive/40" },
  medium: { label: "MED",    tone: "bg-accent text-accent-foreground",                ring: "ring-accent/40" },
  low:    { label: "LOW",    tone: "bg-primary/80 text-primary-foreground",           ring: "ring-primary/40" },
  na:     { label: "N/A",    tone: "bg-muted text-foreground/70",                     ring: "ring-border" },
};
