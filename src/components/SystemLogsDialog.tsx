import { useBitSys } from "@/lib/bitsys";
import { RetroCloseButton } from "@/components/RetroCloseButton";
import { useEffect } from "react";

function pad(n: number) { return n.toString().padStart(2, "0"); }
function fmt(ts: number) {
  const d = new Date(ts);
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${date} ${time}`;
}

export function SystemLogsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const logs = useBitSys((s) => s.logs);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[300] bg-background/70 backdrop-blur-sm flex items-center justify-center p-3" onClick={onClose}>
      <div className="bitos-window w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="bitos-titlebar flex items-center justify-between">
          <span className="text-sm tracking-widest truncate">syslog — byte_sh ({logs.length})</span>
          <RetroCloseButton onClick={onClose} size="xs" title="close" />
        </div>
        <div className="flex-1 overflow-y-auto p-3 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">
          {logs.length === 0 ? (
            <div className="opacity-60">// nothing logged yet.</div>
          ) : logs.map((l, i) => (
            <div key={i} className={
              l.kind === "unlock" ? "text-primary" :
              l.kind === "warn" ? "text-destructive" :
              l.kind === "reward" ? "text-accent" :
              l.kind === "purchase" ? "text-primary" : ""
            }>
              <span className="opacity-60">[{fmt(l.ts)}]</span> - {l.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
