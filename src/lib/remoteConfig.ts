/**
 * BitOS Remote Config — Firestore-backed live config for balancing & events.
 * Doc: config/remote. All values optional; client falls back gracefully.
 *
 *   {
 *     xpMultiplier: number,
 *     coinMultiplier: number,
 *     dailyCoins: number,
 *     event: { active: boolean, title: string, desc: string },
 *     store: { executive: { price: number, available: boolean } },
 *   }
 */
import { create } from "zustand";
import { doc, onSnapshot, type Unsubscribe } from "firebase/firestore";
import { getFbDb } from "./firebase";

export type RemoteConfig = {
  xpMultiplier?: number;
  coinMultiplier?: number;
  dailyCoins?: number;
  event?: { active: boolean; title?: string; desc?: string };
  store?: {
    executive?: { price: number; available: boolean };
  };
};

type State = {
  config: RemoteConfig | null;
  loaded: boolean;
  start: () => void;
  stop: () => void;
};

let unsub: Unsubscribe | null = null;
const CACHE_KEY = "bitos-remote-config";

export const useRemoteConfig = create<State>((set) => ({
  config: (() => {
    if (typeof window === "undefined") return null;
    try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
  })(),
  loaded: false,
  start: () => {
    if (typeof window === "undefined") return;
    if (unsub) return;
    try {
      unsub = onSnapshot(
        doc(getFbDb(), "config", "remote"),
        (snap) => {
          const data = (snap.data() as RemoteConfig | undefined) ?? null;
          set({ config: data, loaded: true });
          if (data) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch {} }
        },
        (e) => { console.error("[remote-config] subscribe failed", e); set({ loaded: true }); },
      );
    } catch (e) { console.error("[remote-config] start failed", e); }
  },
  stop: () => { if (unsub) { try { unsub(); } catch {} unsub = null; } },
}));

// Default Executive theme price (overridden by remote config).
export const DEFAULT_EXECUTIVE_PRICE = 1000;
export function executivePrice(): number {
  const rc = useRemoteConfig.getState().config;
  return rc?.store?.executive?.price ?? DEFAULT_EXECUTIVE_PRICE;
}
export function executiveAvailable(): boolean {
  const rc = useRemoteConfig.getState().config;
  return rc?.store?.executive?.available ?? true;
}
