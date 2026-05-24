import { useEffect, useState } from "react";
import { RetroWindow } from "@/components/RetroWindow";
import { checkForUpdate, downloadApk, isVersionSkipped, skipVersion, type UpdateStatus } from "@/lib/updater";
import { proxy } from "@/lib/proxy/client";
import { Download, X, AlertCircle } from "lucide-react";

export function UpdateModal() {
  const [status, setStatus] = useState<UpdateStatus>({ state: "idle" });
  const [progress, setProgress] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [changelog, setChangelog] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let ok = true;
    setStatus({ state: "checking" });
    checkForUpdate().then((s) => { if (ok) setStatus(s); });
    return () => { ok = false; };
  }, []);

  useEffect(() => {
    if (status.state !== "available") return;
    if (!status.latest.whatsNewUrl) return;
    proxy.whatsNew(status.latest.whatsNewUrl)
      .then(setChangelog)
      .catch(() => setChangelog(status.latest.whatsNew ?? null));
  }, [status]);

  if (status.state !== "available") return null;
  if (dismissed) return null;
  if (isVersionSkipped(status.latest.version) && !status.latest.mandatory) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-md">
        <RetroWindow title="system.update" subtitle={`v${status.installed} → v${status.latest.version}`}>
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <Download className="h-4 w-4 mt-0.5 text-primary shrink-0" />
              <div className="text-sm">
                A new version of BitOS is available.
                {status.latest.mandatory && (
                  <span className="ml-1 inline-flex items-center gap-1 text-destructive font-mono text-xs">
                    <AlertCircle className="h-3 w-3" /> required
                  </span>
                )}
              </div>
            </div>

            {changelog && (
              <div className="max-h-40 overflow-auto text-xs font-mono whitespace-pre-wrap rounded border border-border p-2 bg-muted/30">
                {changelog}
              </div>
            )}

            {downloading && (
              <div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
                <div className="text-[10px] font-mono opacity-60 mt-1">{Math.round(progress * 100)}%</div>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              {!status.latest.mandatory && (
                <button className="bitos-btn !px-2" onClick={() => { skipVersion(status.latest.version); setDismissed(true); }}>
                  skip
                </button>
              )}
              {!status.latest.mandatory && (
                <button className="bitos-btn !px-2" onClick={() => setDismissed(true)} aria-label="later"><X className="h-4 w-4" /></button>
              )}
              <button
                className="bitos-btn !bg-primary !text-primary-foreground"
                disabled={downloading || !status.latest.apkUrl}
                onClick={async () => {
                  setDownloading(true);
                  try { await downloadApk(status.latest.apkUrl, setProgress); }
                  catch (e: any) { console.error("[updater]", e); }
                  finally { setDownloading(false); }
                }}
              >
                {downloading ? "downloading…" : "update now"}
              </button>
            </div>
          </div>
        </RetroWindow>
      </div>
    </div>
  );
}
