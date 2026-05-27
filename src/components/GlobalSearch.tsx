import { useEffect, useMemo, useRef, useState } from "react";
import { Search, TerminalSquare } from "lucide-react";
import { useBitStore } from "@/lib/store";
import { useBitSys } from "@/lib/bitsys";
import { NAV } from "@/data/nav";
import { useNavigate } from "@tanstack/react-router";
import { runCommand } from "@/lib/commands";
import { useTheme, type ThemeName } from "@/contexts/ThemeContext";
import { RetroCloseButton } from "@/components/RetroCloseButton";

type Hit = { id: string; type: "task" | "event" | "habit" | "page"; title: string; sub?: string; to: string };
type Line = { kind: "in" | "out"; text: string };

export function GlobalSearch() {
  const [mode, setMode] = useState<"search" | "term">("search");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<Line[]>([
    { kind: "out", text: "byte_sh v1.2 — type 'help' or 'exit'." },
  ]);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [cmdIdx, setCmdIdx] = useState<number>(-1);

  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const tasks = useBitStore((s) => s.tasks);
  const events = useBitStore((s) => s.events);
  const habits = useBitStore((s) => s.habits);
  const discoveries = useBitSys((s) => s.discoveries);
  const { setTheme } = useTheme();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (mode === "term") return; // terminal sticky
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        enterTerminal();
      }
      if (e.key === "Escape" && mode === "search") setOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [mode]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [history, mode]);

  const enterTerminal = () => {
    setMode("term");
    setOpen(true);
    setQ("");
    useBitSys.getState().unlock("terminal_opened");
    setTimeout(() => inputRef.current?.focus(), 30);
  };
  const exitTerminal = () => {
    setMode("search");
    setOpen(false);
    setQ("");
  };

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    if (!term) {
      return NAV.filter((n) => !n.soon).slice(0, 6).map((n) => ({
        id: n.to, type: "page", title: n.label, sub: n.hint, to: n.to,
      }));
    }
    const out: Hit[] = [];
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

  const go = (to: string) => {
    setOpen(false); setQ("");
    navigate({ to });
  };

  const submit = (cmd: string) => {
    const res = runCommand(cmd, {
      setTheme: (t) => setTheme(t as ThemeName),
      navigate: (to) => navigate({ to }),
      unlockedExecutive: !!discoveries.executiveTheme,
    });
    setCmdHistory((h) => [cmd, ...h].slice(0, 50));
    setCmdIdx(-1);
    if (res.clear) {
      setHistory([{ kind: "out", text: "" }]);
      return;
    }
    setHistory((h) => [...h, { kind: "in", text: cmd }, ...res.lines.map((l) => ({ kind: "out" as const, text: l }))]);
    if (res.exit) exitTerminal();
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && q.trim()) {
      // If matches a known command, slip into terminal mode
      const cfg = useBitSys.getState().commandsConfig?.commands as any[] | undefined;
      const isCmd = cfg?.some((c) => c.cmd.toLowerCase() === q.trim().toLowerCase());
      if (isCmd) {
        enterTerminal();
        setTimeout(() => submit(q.trim()), 10);
        setQ("");
      }
    }
  };

  const onTermKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (q.trim()) submit(q);
      setQ("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const ni = Math.min(cmdHistory.length - 1, cmdIdx + 1);
      if (ni >= 0 && cmdHistory[ni]) { setCmdIdx(ni); setQ(cmdHistory[ni]); }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const ni = cmdIdx - 1;
      if (ni < 0) { setCmdIdx(-1); setQ(""); }
      else { setCmdIdx(ni); setQ(cmdHistory[ni] ?? ""); }
    }
  };

  return (
    <div className="flex-1 max-w-md relative" ref={ref}>
      <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-secondary/60">
        {mode === "term" ? (
          <TerminalSquare className="h-4 w-4 opacity-80 text-primary" />
        ) : (
          <Search className="h-4 w-4 opacity-60" />
        )}
        <span className="font-mono text-[10px] opacity-60 hidden sm:inline">
          {mode === "term" ? "byte_sh $" : ""}
        </span>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); if (mode === "search") setOpen(true); }}
          onFocus={() => { if (mode === "search") setOpen(true); }}
          onKeyDown={mode === "term" ? onTermKey : onSearchKey}
          placeholder={mode === "term" ? "type a command…" : "Search…"}
          className="bg-transparent outline-none text-sm flex-1 placeholder:opacity-60 min-w-0 font-mono"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
        />
        <button
          type="button"
          onClick={enterTerminal}
          aria-label="Open terminal (Ctrl/Cmd+K)"
          className="shrink-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono
                     border border-border rounded
                     bg-[var(--color-secondary)] text-[var(--color-foreground)]
                     shadow-[inset_-1px_-1px_0_0_oklch(0_0_0/0.2),inset_1px_1px_0_0_oklch(1_0_0/0.4)]
                     hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)]
                     active:translate-y-px active:shadow-[inset_1px_1px_0_0_oklch(0_0_0/0.25)]
                     transition-[background,transform] duration-75"
        >
          ⌘K
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-2 bitos-window p-1 z-[100] shadow-2xl max-h-[60vh] overflow-hidden flex flex-col">
          <div className="bitos-titlebar -mx-1 -mt-1 mb-1 text-xs flex items-center justify-between">
            <span className="truncate">{mode === "term" ? "byte_sh.term" : `search.sys${q ? ` — "${q}"` : ""}`}</span>
            {mode === "term" && (
              <RetroCloseButton onClick={exitTerminal} title="exit terminal" size="xs" className="ml-2" />
            )}
          </div>

          {mode === "search" ? (
            hits.length === 0 ? (
              <div className="px-3 py-4 text-xs font-mono opacity-60 text-center">no matches in your universe</div>
            ) : (
              <ul className="space-y-0.5 overflow-y-auto">
                {hits.map((h) => (
                  <li key={h.id}>
                    <button
                      onClick={() => go(h.to)}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-secondary text-left"
                    >
                      <span className="text-[9px] font-mono uppercase opacity-60 w-12">{h.type}</span>
                      <span className="text-sm flex-1 truncate">{h.title}</span>
                      {h.sub && <span className="text-[10px] font-mono opacity-50">{h.sub}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto font-mono text-[12px] leading-relaxed px-2 py-1 whitespace-pre-wrap"
              style={{ maxHeight: "45vh" }}
              onClick={() => inputRef.current?.focus()}
            >
              {history.map((l, i) => (
                <div key={i} className={l.kind === "in" ? "text-primary" : "opacity-90"}>
                  {l.kind === "in" ? <span className="opacity-60">$ </span> : null}
                  {l.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
