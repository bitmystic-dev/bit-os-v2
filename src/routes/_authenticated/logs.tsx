import { createFileRoute, redirect } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useBitSys } from "@/lib/bitsys";

export const Route = createFileRoute("/_authenticated/logs")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (!useBitSys.getState().discoveries.logsPage) {
      throw redirect({ to: "/" });
    }
  },
  component: LogsPage,
  head: () => ({ meta: [{ title: "logs.sys — BitOS" }] }),
});

function pad(n: number) { return n.toString().padStart(2, "0"); }
function fmt(ts: number) {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function LogsPage() {
  const logs = useBitSys((s) => s.logs);
  return (
    <PageShell title="logs.sys" subtitle={`${logs.length} entries · most recent first`}>
      <RetroWindow title="syslog" subtitle="byte_sh">
        <div className="font-mono text-[12px] leading-relaxed max-h-[70vh] overflow-y-auto whitespace-pre-wrap">
          {logs.length === 0 ? (
            <div className="opacity-60">// nothing logged yet.</div>
          ) : (
            logs.map((l, i) => (
              <div key={i} className={
                l.kind === "unlock" ? "text-primary" :
                l.kind === "warn"   ? "text-destructive" :
                l.kind === "egg"    ? "text-accent" : ""
              }>
                <span className="opacity-60">[{fmt(l.ts)}]</span> {l.text}
              </div>
            ))
          )}
        </div>
      </RetroWindow>
    </PageShell>
  );
}
