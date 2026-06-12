import { useEffect, useState } from "react";
import { cmpVersion, getLocalVersion, getRemote, isSnoozed, openInBrowser, snooze, type RemoteVersion, type WhatsNew } from "@/lib/updater";

export function UpdateChecker() {
  const [data, setData] = useState<{ v: RemoteVersion; w: WhatsNew } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [local, remote] = await Promise.all([getLocalVersion(), getRemote()]);
      if (cancelled || !remote) return;
      if (cmpVersion(remote.version.version, local) > 0) {
        setData({ v: remote.version, w: remote.whatsnew });
        if (!isSnoozed(remote.version.version) || remote.version.mandatory) setOpen(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (!open || !data) return null;
  const { v, w } = data;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bitos-window max-w-md w-full">
        <div className="bitos-titlebar">
          <span className="text-sm">update.available</span>
          {!v.mandatory && (
            <button onClick={() => setOpen(false)} className="text-xs opacity-80 hover:opacity-100" aria-label="close">×</button>
          )}
        </div>
        <div className="p-4 space-y-3">
          <div>
            <div className="font-display text-2xl text-primary">BitOS v{v.version}</div>
            {w.date && <div className="font-mono text-[10px] opacity-60">{w.date}</div>}
          </div>
          {w.title && <div className="font-display text-base">{w.title}</div>}
          {w.items?.length > 0 && (
            <ul className="text-sm space-y-1 max-h-48 overflow-auto pr-2">
              {w.items.map((it, i) => (
                <li key={i} className="flex gap-2"><span className="text-primary">›</span><span>{it}</span></li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              className="bitos-btn !bg-primary !text-primary-foreground flex-1"
              onClick={() => { void openInBrowser(v.apkUrl); setOpen(false); }}
            >
              Install Update
            </button>
            {!v.mandatory && (
              <button
                className="bitos-btn flex-1"
                onClick={() => { snooze(v.version); setOpen(false); }}
              >
                Remind Me Later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
