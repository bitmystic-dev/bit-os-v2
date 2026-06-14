/**
 * BitSys — gamification core (coins, XP, levels, achievements, purchases, logs).
 * Persists at users/{uid}/system/main. All state syncs through Firebase.
 *
 * Anti-abuse model:
 *   - habitRewards[habitId][isoDate] = { xp, coins } records what was granted.
 *     Toggling a day that already has a record does NOT re-grant.
 *     Un-toggling a day that has a record reverses exactly that grant.
 *     Deleting a habit reverses every recorded grant for that habit.
 *   - taskRewards[taskId] = { xp, coins } same idea per task.
 *   - dailyReward = { date, claimed } — at most one "daily bonus" per local day,
 *     only granted after at least one habit/task completion that day.
 */
import { create } from "zustand";
import { doc, getDoc, onSnapshot, setDoc, type Unsubscribe } from "firebase/firestore";
import { getFbDb } from "./firebase";
import { toast } from "sonner";
import { useRemoteConfig } from "./remoteConfig";

export type AchievementDef = {
  id: string; title: string; desc: string; hidden: boolean; xp: number;
};
export type AchievementState = { unlocked: boolean; at?: number };

export type LogEntry = { ts: number; text: string; kind?: "info" | "unlock" | "reward" | "purchase" | "warn" };

export type Purchases = { themes: string[] };
export type DailyReward = { date: string; claimed: boolean };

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

// Base reward values — multiplied by remote-config multipliers at grant time.
const BASE = {
  habitXp: 15,
  habitCoins: 10,
  taskXp: 10,
  taskCoins: 5,
  dailyCoins: 50,
};

function toISODateLocal(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type Persisted = {
  xp: number;
  coins: number;
  achievements: Record<string, AchievementState>;
  logs: LogEntry[];
  purchases: Purchases;
  dailyReward: DailyReward;
  habitRewards: Record<string, Record<string, { xp: number; coins: number }>>;
  taskRewards: Record<string, { xp: number; coins: number }>;
};

type State = Persisted & {
  loaded: boolean;
  uid: string | null;
  defs: AchievementDef[];

  hydrate: (uid: string | null) => Promise<void>;
  loadConfigs: () => Promise<void>;
  addLog: (text: string, kind?: LogEntry["kind"]) => void;
  unlock: (id: string) => void;

  // Reward APIs (idempotent — safe to call from UI/store hooks)
  rewardHabitDay: (habitId: string, isoDate: string) => void;
  revokeHabitDay: (habitId: string, isoDate: string) => void;
  revokeAllHabit: (habitId: string) => void;
  rewardTask: (taskId: string) => void;
  revokeTask: (taskId: string) => void;

  // Daily bonus
  tryClaimDaily: () => void;

  // Store
  purchaseTheme: (themeId: string, price: number) => boolean;
  ownsTheme: (themeId: string) => boolean;

  reset: () => void;
};

const EMPTY: Persisted = {
  xp: 0,
  coins: 0,
  achievements: {},
  logs: [],
  purchases: { themes: [] },
  dailyReward: { date: "", claimed: false },
  habitRewards: {},
  taskRewards: {},
};

function sysDoc(uid: string) { return doc(getFbDb(), "users", uid, "system", "main"); }

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let liveUnsub: Unsubscribe | null = null;

function scheduleSave(uid: string, snapshot: Partial<Persisted>) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    setDoc(sysDoc(uid), snapshot, { merge: true }).catch((e) => console.error("[bitsys] save fail", e));
  }, 200);
}

function multipliers() {
  const rc = useRemoteConfig.getState().config;
  return {
    xp: rc?.xpMultiplier ?? 1,
    coins: rc?.coinMultiplier ?? 1,
    dailyCoins: rc?.dailyCoins ?? BASE.dailyCoins,
  };
}

function popup(text: string) {
  toast(text, { duration: 1800, className: "font-mono text-xs" });
}
function emitGain(xp: number, coins: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("bitos:xp-gain", { detail: { xp, coins } }));
}
function emitLevelUp(level: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("bitos:level-up", { detail: { level } }));
}

export const useBitSys = create<State>((set, get) => ({
  loaded: false,
  uid: null,
  defs: [],
  ...EMPTY,

  loadConfigs: async () => {
    try {
      const a = await fetch("/easter-eggs/achievements.json").then((r) => r.json());
      set({ defs: a.achievements ?? [] });
    } catch (e) {
      console.error("[bitsys] config load failed", e);
    }
  },

  hydrate: async (uid) => {
    if (liveUnsub) { try { liveUnsub(); } catch {} liveUnsub = null; }
    if (!uid) { set({ uid: null, loaded: false, ...EMPTY }); return; }
    set({ uid });
    try {
      const snap = await getDoc(sysDoc(uid));
      const d = snap.data() as Partial<Persisted> | undefined;
      set({
        xp: d?.xp ?? 0,
        coins: d?.coins ?? 0,
        achievements: d?.achievements ?? {},
        logs: d?.logs ?? [],
        purchases: { themes: d?.purchases?.themes ?? [] },
        dailyReward: d?.dailyReward ?? { date: "", claimed: false },
        habitRewards: d?.habitRewards ?? {},
        taskRewards: d?.taskRewards ?? {},
        loaded: true,
      });
      if (!(d?.achievements ?? {})["first_boot"]) get().unlock("first_boot");

      // Live sync — keeps coins/xp consistent across devices.
      liveUnsub = onSnapshot(sysDoc(uid), (s) => {
        const r = s.data() as Partial<Persisted> | undefined;
        if (!r) return;
        set((prev) => ({
          xp: r.xp ?? prev.xp,
          coins: r.coins ?? prev.coins,
          achievements: r.achievements ?? prev.achievements,
          logs: r.logs ?? prev.logs,
          purchases: { themes: r.purchases?.themes ?? prev.purchases.themes },
          dailyReward: r.dailyReward ?? prev.dailyReward,
          habitRewards: r.habitRewards ?? prev.habitRewards,
          taskRewards: r.taskRewards ?? prev.taskRewards,
        }));
      });
    } catch (e) {
      console.error("[bitsys] hydrate failed", e);
      set({ loaded: true });
    }
  },

  addLog: (text, kind = "info") => {
    set((s) => {
      const logs = [{ ts: Date.now(), text, kind }, ...s.logs].slice(0, 250);
      if (s.uid) scheduleSave(s.uid, { logs });
      return { logs };
    });
  },

  unlock: (id) => {
    const s = get();
    if (s.achievements[id]?.unlocked) return;
    const def = s.defs.find((d) => d.id === id);
    const next = { ...s.achievements, [id]: { unlocked: true, at: Date.now() } };
    const xp = s.xp + (def?.xp ?? 0);
    const level = levelFromXp(xp);
    const prevLevel = levelFromXp(s.xp);
    set({ achievements: next, xp });
    if (s.uid) scheduleSave(s.uid, { achievements: next, xp });
    if (def) {
      get().addLog(`ACHIEVEMENT — ${def.title.toUpperCase()} (+${def.xp} XP)`, "unlock");
      toast.success(`🏆 ${def.title}`, { description: `${def.desc} · +${def.xp} XP` });
      if (level > prevLevel) toast.success(`⬆ LEVEL ${level}`, { description: "Rank progression" });
    }
  },

  rewardHabitDay: (habitId, isoDate) => {
    const s = get();
    const already = s.habitRewards[habitId]?.[isoDate];
    if (already) return; // anti-abuse: never reward twice for same day
    const mult = multipliers();
    const xpGain = Math.round(BASE.habitXp * mult.xp);
    const coinsGain = Math.round(BASE.habitCoins * mult.coins);
    const habitRewards = {
      ...s.habitRewards,
      [habitId]: { ...(s.habitRewards[habitId] ?? {}), [isoDate]: { xp: xpGain, coins: coinsGain } },
    };
    const prevLvl = levelFromXp(s.xp);
    const xp = s.xp + xpGain;
    const coins = s.coins + coinsGain;
    set({ habitRewards, xp, coins });
    if (s.uid) scheduleSave(s.uid, { habitRewards, xp, coins });
    popup(`+${xpGain} XP · +${coinsGain} ¢`);
    emitGain(xpGain, coinsGain);
    get().addLog(`HABIT REWARD +${xpGain}XP +${coinsGain}¢`, "reward");
    if (levelFromXp(xp) > prevLvl) { toast.success(`⬆ LEVEL ${levelFromXp(xp)}`); emitLevelUp(levelFromXp(xp)); }
    // milestone achievements based on total completed habit-days
    const total = Object.values(habitRewards).reduce((n, d) => n + Object.keys(d).length, 0);
    if (total === 5) get().unlock("habit_5");
    if (total === 25) get().unlock("habit_25");
    if (total === 100) get().unlock("habit_100");
    get().tryClaimDaily();
  },

  revokeHabitDay: (habitId, isoDate) => {
    const s = get();
    const grant = s.habitRewards[habitId]?.[isoDate];
    if (!grant) return;
    const habitDays = { ...(s.habitRewards[habitId] ?? {}) };
    delete habitDays[isoDate];
    const habitRewards = { ...s.habitRewards, [habitId]: habitDays };
    if (Object.keys(habitDays).length === 0) delete habitRewards[habitId];
    const xp = Math.max(0, s.xp - grant.xp);
    const coins = Math.max(0, s.coins - grant.coins);
    set({ habitRewards, xp, coins });
    if (s.uid) scheduleSave(s.uid, { habitRewards, xp, coins });
    popup(`−${grant.xp} XP · −${grant.coins} ¢`);
    get().addLog(`HABIT REVOKE −${grant.xp}XP −${grant.coins}¢`, "warn");
  },

  revokeAllHabit: (habitId) => {
    const s = get();
    const days = s.habitRewards[habitId];
    if (!days) return;
    let xpLost = 0, coinsLost = 0;
    for (const v of Object.values(days)) { xpLost += v.xp; coinsLost += v.coins; }
    const habitRewards = { ...s.habitRewards };
    delete habitRewards[habitId];
    const xp = Math.max(0, s.xp - xpLost);
    const coins = Math.max(0, s.coins - coinsLost);
    set({ habitRewards, xp, coins });
    if (s.uid) scheduleSave(s.uid, { habitRewards, xp, coins });
    if (xpLost || coinsLost) {
      popup(`−${xpLost} XP · −${coinsLost} ¢`);
      get().addLog(`HABIT DELETED — reversed ${xpLost}XP ${coinsLost}¢`, "warn");
    }
  },

  rewardTask: (taskId) => {
    const s = get();
    if (s.taskRewards[taskId]) return;
    const mult = multipliers();
    const xpGain = Math.round(BASE.taskXp * mult.xp);
    const coinsGain = Math.round(BASE.taskCoins * mult.coins);
    const taskRewards = { ...s.taskRewards, [taskId]: { xp: xpGain, coins: coinsGain } };
    const prevLvl = levelFromXp(s.xp);
    const xp = s.xp + xpGain;
    const coins = s.coins + coinsGain;
    set({ taskRewards, xp, coins });
    if (s.uid) scheduleSave(s.uid, { taskRewards, xp, coins });
    popup(`+${xpGain} XP · +${coinsGain} ¢`);
    emitGain(xpGain, coinsGain);
    get().addLog(`TASK REWARD +${xpGain}XP +${coinsGain}¢`, "reward");
    if (levelFromXp(xp) > prevLvl) { toast.success(`⬆ LEVEL ${levelFromXp(xp)}`); emitLevelUp(levelFromXp(xp)); }
    get().tryClaimDaily();
  },

  revokeTask: (taskId) => {
    const s = get();
    const grant = s.taskRewards[taskId];
    if (!grant) return;
    const taskRewards = { ...s.taskRewards };
    delete taskRewards[taskId];
    const xp = Math.max(0, s.xp - grant.xp);
    const coins = Math.max(0, s.coins - grant.coins);
    set({ taskRewards, xp, coins });
    if (s.uid) scheduleSave(s.uid, { taskRewards, xp, coins });
    popup(`−${grant.xp} XP · −${grant.coins} ¢`);
    get().addLog(`TASK REVOKE −${grant.xp}XP −${grant.coins}¢`, "warn");
  },

  tryClaimDaily: () => {
    const s = get();
    const today = toISODateLocal();
    if (s.dailyReward.date === today && s.dailyReward.claimed) return;
    const mult = multipliers();
    const gain = Math.round(mult.dailyCoins);
    const coins = s.coins + gain;
    const dailyReward = { date: today, claimed: true };
    set({ coins, dailyReward });
    if (s.uid) scheduleSave(s.uid, { coins, dailyReward });
    toast.success(`☀ DAILY BONUS +${gain} ¢`, { description: "Logged a completion today" });
    emitGain(0, gain);
    get().addLog(`DAILY BONUS +${gain}¢`, "reward");
  },

  purchaseTheme: (themeId, price) => {
    const s = get();
    if (s.purchases.themes.includes(themeId)) return true;
    if (s.coins < price) {
      toast.error("Not enough coins", { description: `${price - s.coins} ¢ short` });
      return false;
    }
    const coins = s.coins - price;
    const purchases = { themes: [...s.purchases.themes, themeId] };
    set({ coins, purchases });
    if (s.uid) scheduleSave(s.uid, { coins, purchases });
    toast.success(`✓ Purchased: ${themeId}`, { description: `−${price} ¢` });
    get().addLog(`PURCHASED ${themeId.toUpperCase()} (−${price}¢)`, "purchase");
    return true;
  },

  ownsTheme: (themeId) => get().purchases.themes.includes(themeId),

  reset: () => {
    set({ ...EMPTY });
    if (get().uid) scheduleSave(get().uid!, EMPTY);
    get().addLog("PROGRESS RESET", "warn");
  },
}));

// Public helper: report streak milestones
export function reportStreak(streak: number) {
  const u = useBitSys.getState().unlock;
  if (streak >= 7) u("streak_7");
  if (streak >= 30) u("streak_30");
}
