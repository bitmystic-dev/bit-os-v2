import { useEffect, useState } from "react";
import { RetroWindow } from "@/components/RetroWindow";
import { getInstalledVersion, markVersionSeen, shouldShowWhatsNew } from "@/lib/updater";
import { proxy } from "@/lib/proxy/client";
import { Sparkles } from "lucide-react";

export function WhatsNewModal() {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState<string>("");
  const [version, setVersion] = useState<string>("");

  useEffect(() => {
    (async () => {
      const installed = await getInstalledVersion();
      if (!shouldShowWhatsNew(installed)) return;
      try {
        const info = await proxy.version();
        let text = info.whatsNew ?? "";
        if (!text && info.whatsNewUrl) {
          try { text = await proxy.whatsNew(info.whatsNewUrl); } catch {}
        }
        if (!text) text = `What's new in v${installed}.\nThis is a quiet release.`;
        setVersion(installed);
        setBody(text);
        setOpen(true);
      } catch {
        // Silent fail — never block app boot
        markVersionSeen(installed);
      }
    })();
  }, []);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[290] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-md">
        <RetroWindow title="whats.new" subtitle={`v${version}`} icon={<Sparkles className="h-3.5 w-3.5" />}>
          <div className="max-h-[55vh] overflow-auto text-sm whitespace-pre-wrap font-mono opacity-90">
            {body}
          </div>
          <div className="mt-3 flex justify-end">
            <button className="bitos-btn !bg-primary !text-primary-foreground" onClick={() => { markVersionSeen(version); setOpen(false); }}>
              continue
            </button>
          </div>
        </RetroWindow>
      </div>
    </div>
  );
}
