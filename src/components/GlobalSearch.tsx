import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Zap } from "lucide-react";
import { useBitStore } from "@/lib/store";
import { NAV } from "@/data/nav";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

type Hit = {
  id: string;
  type: "task" | "event" | "habit" | "page" | "action";
  title: string;
  sub?: string;
  to?: string;
  run?: () => void;
};

/**
 * Command Palette 2.0
 * - Search tasks, habits, events, pages.
 * - Quick actions: add task, add habit, open store, focus mode, copy uid, reload OS.
 * - Keyboard nav: ↑/↓ to move, Enter to execute, Esc to close, ⌘K/Ctrl+K to open.
 */
export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const tasks = useBitStore((s) => s.tasks);
  const events = useBitStore((s) => s.events);
  const habits = useBitStore((s) => s.habits);
  const addTask = useBitStore((s) => s.addTask);
  const addHabit = useBitStore((s) => s.addHabit);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => inputRef.current?.focus(), 30);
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

  const ACTIONS: Hit[] = useMemo(() => [
    { id: "act-add-task", type: "action", title: "New task…", sub: "quick add",
      run: () => {
        const t = window.prompt("Task title");
        if (t?.trim()) { addTask({ title: t.trim(), priority: "medium" }); toast.success("task added"); }
      } },
    { id: "act-add-habit", type: "action", title: "New habit…", sub: "quick add",
      run: () => {
        const n = window.prompt("Habit name");
        if (n?.trim()) { addHabit(n.trim()); toast.success("habit added"); }
      } },
    { id: "act-store", type: "action", title: "Open Store", sub: "shop.sys", to: "/store" },
    { id: "act-achievements", type: "action", title: "Open Achievements", sub: "trophies", to: "/achievements" },
    { id: "act-reload", type: "action", title: "Reload BitOS", sub: "system",
      run: () => window.location.reload() },
  ], [addTask, addHabit]);

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    if (!term) {
      const pages = NAV.filter((n) => !n.soon).slice(0, 5).map<Hit>((n) => ({
        id: n.to, type: "page", title: n.label, sub: n.hint, to: n.to,
      }));
      return [...ACTIONS, ...pages];
    }
    const out: Hit[] = [];
    for (const a of ACTIONS) if (a.title.toLowerCase().includes(term)) out.push(a);
    for (const t of tasks) if (t.title.toLowerCase().includes(term))
      out.push({ id: "t-" + t.id, type: "task", title: t.title, sub: t.status === "done" ? "done" : t.priority, to: "/planner" });
    for (const e of events) if (e.title.toLowerCase().includes(term))
      out.push({ id: "e-" + e.id, type: "event", title: e.title, sub: `${e.date}${e.time ? " " + e.time : ""}`, to: "/planner" });
    for (const h of habits) if (h.name.toLowerCase().includes(term))
      out.push({ id: "h-" + h.id, type: "habit", title: h.name, sub: "habit", to: "/habits" });
    for (const n of NAV) if (n.label.toLowerCase().includes(term))
      out.push({ id: "p-" + n.to, type: "page", title: n.label, sub: "page", to: n.to });
    return out.slice(0, 16);
  }, [q, tasks, events, habits, ACTIONS]);

  useEffect(() => { setCursor(0); }, [q, open]);

  const exec = (h: Hit) => {
    setOpen(false); setQ("");
    if (h.run) h.run();
    if (h.to) navigate({ to: h.to });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); const h = hits[cursor]; if (h) exec(h); }
  };

  return (
    <div className="flex-1 max-w-md relative" ref={ref}>
      <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-secondary/60">
        <Search className="h-4 w-4 opacity-60" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search or run command…"
          className="bg-transparent outline-none text-sm flex-1 placeholder:opacity-60 min-w-0"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
        />
        <span className="shrink-0 hidden sm:inline px-1.5 py-0.5 text-[10px] font-mono border border-border rounded opacity-60">⌘K</span>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-2 bitos-window p-1 z-[100] shadow-2xl max-h-[60vh] overflow-hidden flex flex-col">
          <div className="bitos-titlebar -mx-1 -mt-1 mb-1 text-xs">
            <span className="truncate">cmd.palette{q ? ` — "${q}"` : ""}</span>
          </div>
          {hits.length === 0 ? (
            <div className="px-3 py-4 text-xs font-mono opacity-60 text-center">no matches</div>
          ) : (
            <ul className="space-y-0.5 overflow-y-auto">
              {hits.map((h, i) => (
                <li key={h.id}>
                  <button
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => exec(h)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left ${
                      i === cursor ? "bg-secondary" : "hover:bg-secondary/60"
                    }`}
                  >
                    {h.type === "action" ? (
                      <Zap className="h-3 w-3 text-primary shrink-0" />
                    ) : (
                      <span className="text-[9px] font-mono uppercase opacity-60 w-12 shrink-0">{h.type}</span>
                    )}
                    <span className="text-sm flex-1 truncate">{h.title}</span>
                    {h.sub && <span className="text-[10px] font-mono opacity-50">{h.sub}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-border mt-1 px-2 py-1 text-[10px] font-mono opacity-50 flex justify-between">
            <span>↑↓ navigate · ↵ run · esc close</span>
            <span>{hits.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}
