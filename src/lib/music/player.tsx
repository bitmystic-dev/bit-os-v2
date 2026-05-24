/**
 * Global BitOS music player. Single <audio> element, queue, MediaSession,
 * persists "now playing" + queue + last position to localStorage.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { proxy } from "@/lib/proxy/client";

export type TrackSource = "url" | "upload" | "tidal";

export type Track = {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  artwork?: string;
  source: TrackSource;
  /** raw reference — URL for "url"/"upload", track id for "tidal". */
  ref: string;
  durationSec?: number;
  addedAt: number;
};

type PlayerState = {
  queue: Track[];
  index: number;
  playing: boolean;
  position: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: "off" | "one" | "all";
  loading: boolean;
  error: string | null;
};

type Ctx = PlayerState & {
  current: Track | null;
  play: (queue?: Track[], startIndex?: number) => Promise<void>;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  setVolume: (v: number) => void;
  setShuffle: (b: boolean) => void;
  setRepeat: (r: "off" | "one" | "all") => void;
  enqueue: (t: Track | Track[]) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
};

const PlayerContext = createContext<Ctx | null>(null);
const STORE_KEY = "bitos:player:v1";

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<PlayerState>({
    queue: [], index: -1, playing: false, position: 0, duration: 0,
    volume: 0.8, shuffle: false, repeat: "off", loading: false, error: null,
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  // Lazy <audio> creation (web only)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const a = new Audio();
    a.preload = "metadata";
    audioRef.current = a;

    const onTime = () => setState((s) => ({ ...s, position: a.currentTime }));
    const onDur = () => setState((s) => ({ ...s, duration: a.duration || 0 }));
    const onEnd = () => handleEnded();
    const onPlay = () => setState((s) => ({ ...s, playing: true }));
    const onPause = () => setState((s) => ({ ...s, playing: false }));
    const onErr = () => setState((s) => ({ ...s, error: "Playback error", loading: false, playing: false }));
    const onWait = () => setState((s) => ({ ...s, loading: true }));
    const onPlaying = () => setState((s) => ({ ...s, loading: false }));
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("durationchange", onDur);
    a.addEventListener("ended", onEnd);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("error", onErr);
    a.addEventListener("waiting", onWait);
    a.addEventListener("playing", onPlaying);

    // restore
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.queue?.length) {
          setState((s) => ({
            ...s,
            queue: saved.queue,
            index: Math.min(saved.index ?? 0, saved.queue.length - 1),
            volume: saved.volume ?? s.volume,
            shuffle: !!saved.shuffle,
            repeat: saved.repeat ?? "off",
          }));
        }
      }
    } catch {}

    return () => {
      a.pause();
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("durationchange", onDur);
      a.removeEventListener("ended", onEnd);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("error", onErr);
      a.removeEventListener("waiting", onWait);
      a.removeEventListener("playing", onPlaying);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // persist
  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = setTimeout(() => {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        queue: state.queue, index: state.index, volume: state.volume,
        shuffle: state.shuffle, repeat: state.repeat,
      }));
    }, 300);
    return () => clearTimeout(t);
  }, [state.queue, state.index, state.volume, state.shuffle, state.repeat]);

  // volume sync
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = state.volume;
  }, [state.volume]);

  const current = state.index >= 0 ? state.queue[state.index] ?? null : null;

  // MediaSession metadata
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    if (!current) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist ?? "",
        album: current.album ?? "",
        artwork: current.artwork ? [{ src: current.artwork, sizes: "512x512" }] : [],
      });
      navigator.mediaSession.setActionHandler("play", () => audioRef.current?.play());
      navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
      navigator.mediaSession.setActionHandler("nexttrack", () => next());
      navigator.mediaSession.setActionHandler("previoustrack", () => prev());
    } catch {}
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAndPlay = useCallback(async (track: Track) => {
    const a = audioRef.current; if (!a) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const r = await proxy.resolveMusic(track.source, track.ref);
      if (!r.ok || !r.url) throw new Error(r.error || "resolve failed");
      a.src = r.url;
      a.crossOrigin = "anonymous";
      await a.play();
    } catch (e: any) {
      setState((s) => ({ ...s, loading: false, playing: false, error: e?.message ?? "Cannot play" }));
    }
  }, []);

  const play = useCallback(async (queue?: Track[], startIndex = 0) => {
    if (queue && queue.length) {
      setState((s) => ({ ...s, queue, index: startIndex }));
      await loadAndPlay(queue[startIndex]);
      return;
    }
    const a = audioRef.current; if (!a) return;
    if (current) { try { await a.play(); } catch {} }
    else if (state.queue.length) { await loadAndPlay(state.queue[Math.max(0, state.index)] ?? state.queue[0]); }
  }, [current, loadAndPlay, state.queue, state.index]);

  const pause = useCallback(() => { audioRef.current?.pause(); }, []);
  const toggle = useCallback(() => { state.playing ? pause() : play(); }, [state.playing, pause, play]);

  const next = useCallback(() => {
    const { queue, index, shuffle, repeat } = stateRef.current;
    if (!queue.length) return;
    let n = index + 1;
    if (shuffle) n = Math.floor(Math.random() * queue.length);
    if (n >= queue.length) {
      if (repeat === "all") n = 0;
      else { audioRef.current?.pause(); setState((s) => ({ ...s, playing: false })); return; }
    }
    setState((s) => ({ ...s, index: n }));
    loadAndPlay(queue[n]);
  }, [loadAndPlay]);

  const prev = useCallback(() => {
    const { queue, index } = stateRef.current;
    if (!queue.length) return;
    if ((audioRef.current?.currentTime ?? 0) > 3) { audioRef.current!.currentTime = 0; return; }
    const n = Math.max(0, index - 1);
    setState((s) => ({ ...s, index: n }));
    loadAndPlay(queue[n]);
  }, [loadAndPlay]);

  function handleEnded() {
    const { repeat } = stateRef.current;
    if (repeat === "one") {
      const a = audioRef.current; if (a) { a.currentTime = 0; a.play(); }
      return;
    }
    next();
  }

  const seek = useCallback((sec: number) => { if (audioRef.current) audioRef.current.currentTime = sec; }, []);
  const setVolume = useCallback((v: number) => setState((s) => ({ ...s, volume: Math.max(0, Math.min(1, v)) })), []);
  const setShuffle = useCallback((b: boolean) => setState((s) => ({ ...s, shuffle: b })), []);
  const setRepeat = useCallback((r: "off" | "one" | "all") => setState((s) => ({ ...s, repeat: r })), []);
  const enqueue = useCallback((t: Track | Track[]) => {
    const items = Array.isArray(t) ? t : [t];
    setState((s) => ({ ...s, queue: [...s.queue, ...items], index: s.index < 0 ? 0 : s.index }));
  }, []);
  const removeFromQueue = useCallback((i: number) => {
    setState((s) => {
      const q = s.queue.slice(); q.splice(i, 1);
      let idx = s.index;
      if (i < s.index) idx -= 1;
      else if (i === s.index) idx = Math.min(idx, q.length - 1);
      return { ...s, queue: q, index: idx };
    });
  }, []);
  const clearQueue = useCallback(() => { audioRef.current?.pause(); setState((s) => ({ ...s, queue: [], index: -1, playing: false })); }, []);

  const value = useMemo<Ctx>(() => ({
    ...state, current, play, pause, toggle, next, prev, seek,
    setVolume, setShuffle, setRepeat, enqueue, removeFromQueue, clearQueue,
  }), [state, current, play, pause, toggle, next, prev, seek, setVolume, setShuffle, setRepeat, enqueue, removeFromQueue, clearQueue]);

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const c = useContext(PlayerContext);
  if (!c) throw new Error("usePlayer outside PlayerProvider");
  return c;
}
