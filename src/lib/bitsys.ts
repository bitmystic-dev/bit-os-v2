/**
 * BitSys — gamification, achievements, system logs, hidden discoveries.
 * Persists to Firestore at users/{uid}/system/main, hydrated on auth.
 */
import { create } from "zustand";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFbDb } from "./firebase";
import { toast } from "sonner";

export type AchievementDef = {
  id: string; title: string; desc: string; hidden: boolean; xp: number;
};
export type AchievementState = { unlocked: boolean; at?: number };

export type LogEntry = { ts: number; text: string; kind?: "info" | "unlock" | "egg" | "warn" };

export type Discoveries = {
  achievementsPage?: boolean;
  logsPage?: boolean;
  executiveTheme?: boolean;
};

export const RANKS = [
  { name: "Intern",     min: 0 },
  { name: "Operator",   min: 200 },
  { name: "Architect",  min: 800 },
  { name: "Director",   min: 2000 },
  { name: "Executive",  min: 5000 },
];

export function xpForLevel(level: number) {
  return Math.round(100 * Math.pow(level, 1.6));
}
export function levelFromXp(xp: number) {
  let lvl = 1;
  while (xp >= xpForLevel(lvl + 1)) lvl++;
  return lvl;
}
export function rankFromXp(xp: number) {
  let r = RANKS[0];
  for (const x of RANKS) if (xp >= x.min) r = x;
  return r;
}

type State = {
  loaded: boolean;
  uid: string | null;
  xp: number;
  habitCompletions: number;
  achievements: Record<string, AchievementState>;
  logs: LogEntry[];
  discoveries: Discoveries;
  defs: AchievementDef[];
  commandsConfig: any | null;
  secretsConfig: any | null;

  hydrate: (uid: string | null) => Promise<void>;
  loadConfigs: () => Promise<void>;
  addLog: (text: string, kind?: LogEntry["kind"]) => void;
  unlock: (id: string) => void;
  awardXp: (n: number, reason?: string) => void;
  recordHabitDay: () => void;
  discover: (k: keyof Discoveries) => void;
  reset: () => void;
};

const EMPTY = {
  xp: 0,
  habitCompletions: 0,
  achievements: {} as Record<string, AchievementState>,
  logs: [] as LogEntry[],
  discoveries: {} as Discoveries,
};

function sysDoc(uid: string) { return doc(getFbDb(), "users", uid, "system", "main"); }

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave(uid: string, snapshot: any) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    setDoc(sysDoc(uid), snapshot, { merge: true }).catch((e) => console.error("[bitsys] save fail", e));
  }, 200);
}

export const useBitSys = create<State>((set, get) => ({
  loaded: false,
  uid: null,
  ...EMPTY,
  defs: [],
  commandsConfig: null,
  secretsConfig: null,

  loadConfigs: async () => {
    try {
      const [c, a, s] = await Promise.all([
        fetch("/easter-eggs/commands.json").then((r) => r.json()),
        fetch("/easter-eggs/achievements.json").then((r) => r.json()),
        fetch("/easter-eggs/secrets.json").then((r) => r.json()),
      ]);
      set({ commandsConfig: c, defs: a.achievements ?? [], secretsConfig: s });
    } catch (e) {
      console.error("[bitsys] config load failed", e);
    }
  },

  hydrate: async (uid) => {
    if (!uid) {
      set({ uid: null, loaded: false, ...EMPTY });
      return;
    }
    set({ uid });
    try {
      const snap = await getDoc(sysDoc(uid));
      const d = snap.data() as Partial<typeof EMPTY> | undefined;
      set({
        xp: d?.xp ?? 0,
        habitCompletions: d?.habitCompletions ?? 0,
        achievements: d?.achievements ?? {},
        logs: d?.logs ?? [],
        discoveries: d?.discoveries ?? {},
        loaded: true,
      });
      // First-time bootstrap achievement
      if (!(d?.achievements ?? {})["first_boot"]) {
        get().unlock("first_boot");
      }
    } catch (e) {
      console.error("[bitsys] hydrate failed", e);
      set({ loaded: true });
    }
  },

  addLog: (text, kind = "info") => {
    set((s) => {
      const logs = [{ ts: Date.now(), text, kind }, ...s.logs].slice(0, 250);
      const uid = s.uid;
      if (uid) scheduleSave(uid, { logs });
      return { logs };
    });
  },

  unlock: (id) => {
    const s = get();
    const def = s.defs.find((d) => d.id === id);
    if (s.achievements[id]?.unlocked) return;
    const next = { ...s.achievements, [id]: { unlocked: true, at: Date.now() } };
    const xp = s.xp + (def?.xp ?? 0);
    set({ achievements: next, xp });
    const uid = s.uid;
    if (uid) scheduleSave(uid, { achievements: next, xp });
    if (def) {
      const log = `ACHIEVEMENT UNLOCKED — ${def.title.toUpperCase()} (+${def.xp} XP)`;
      get().addLog(log, "unlock");
      toast.success(`🏆 ${def.title}`, { description: `${def.desc} · +${def.xp} XP` });
    }
  },

  awardXp: (n, reason) => {
    const s = get();
    const xp = s.xp + n;
    const oldLvl = levelFromXp(s.xp);
    const newLvl = levelFromXp(xp);
    set({ xp });
    const uid = s.uid;
    if (uid) scheduleSave(uid, { xp });
    if (newLvl > oldLvl) {
      get().addLog(`LEVEL UP — reached level ${newLvl}`, "unlock");
      toast.success(`⬆ Level ${newLvl}`, { description: `${reason ?? "Progress made"}` });
    }
  },

  recordHabitDay: () => {
    const s = get();
    const habitCompletions = s.habitCompletions + 1;
    set({ habitCompletions });
    const uid = s.uid;
    if (uid) scheduleSave(uid, { habitCompletions });
    get().awardXp(15, "Habit completed");
    if (habitCompletions === 5) get().unlock("habit_5");
    if (habitCompletions === 25) get().unlock("habit_25");
    if (habitCompletions === 100) get().unlock("habit_100");
  },

  discover: (k) => {
    const s = get();
    if (s.discoveries[k]) return;
    const discoveries = { ...s.discoveries, [k]: true };
    set({ discoveries });
    const uid = s.uid;
    if (uid) scheduleSave(uid, { discoveries });
  },

  reset: () => {
    set({ ...EMPTY });
    const uid = get().uid;
    if (uid) scheduleSave(uid, EMPTY);
    get().addLog("PROGRESS RESET", "warn");
  },
}));

// Public helper: report streak milestones
export function reportStreak(streak: number) {
  const u = useBitSys.getState().unlock;
  if (streak >= 7) u("streak_7");
  if (streak >= 30) u("streak_30");
}
