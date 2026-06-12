import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useBitSys } from "@/lib/bitsys";
import { useTheme, THEMES, type ThemeName } from "@/contexts/ThemeContext";
import { useRemoteConfig, executivePrice, executiveAvailable } from "@/lib/remoteConfig";
import { Coins, Check, Eye } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/store")({
  component: StorePage,
  head: () => ({ meta: [{ title: "Store — BitOS" }] }),
});

function ThemePreviewSwatch({ theme }: { theme: { id: string; label: string; swatch: string[] } }) {
  return (
    <div className="rounded-md border border-border p-3 bg-secondary/40">
      <div className="flex gap-1.5 mb-2">
        {theme.swatch.map((c, i) => (
          <span key={i} className="h-8 w-8 rounded border border-border" style={{ background: c }} />
        ))}
      </div>
      <div className="font-display text-sm">{theme.label}</div>
      <div className="font-mono text-[10px] opacity-60 mt-1">// preview</div>
    </div>
  );
}

function StorePage() {
  const coins = useBitSys((s) => s.coins);
  const purchaseTheme = useBitSys((s) => s.purchaseTheme);
  const ownsTheme = useBitSys((s) => s.ownsTheme);
  const purchases = useBitSys((s) => s.purchases);
  const event = useRemoteConfig((s) => s.config?.event);
  const { setTheme } = useTheme();
  const [previewing, setPreviewing] = useState<string | null>(null);

  const executive = THEMES.find((t) => t.id === "executive")!;
  const execPrice = executivePrice();
  const execAvailable = executiveAvailable();
  const ownsExec = ownsTheme("executive");

  const handlePurchase = (id: string, price: number) => {
    const ok = purchaseTheme(id, price);
    if (ok && id === "executive") {
      useBitSys.getState().unlock("buy_executive");
      setTheme("executive" as ThemeName);
    }
  };

  return (
    <PageShell title="store.sys" subtitle={`balance ${coins} ¢`}>
      {event?.active && (
        <div className="mb-3">
          <RetroWindow title="event.live" subtitle={event.title ?? "active"}>
            <p className="text-sm font-mono opacity-90">{event.desc ?? "Limited-time event running."}</p>
          </RetroWindow>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <RetroWindow title="themes.shop" subtitle="purchasable cosmetics">
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-md border border-border bg-secondary/30">
              <div className="shrink-0">
                <ThemePreviewSwatch theme={executive} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-display text-lg">Executive</div>
                  <div className="font-mono text-xs flex items-center gap-1 text-accent">
                    <Coins className="h-3 w-3" />{execPrice}
                  </div>
                </div>
                <p className="text-xs opacity-80 mt-1">
                  Matte black workstation with chrome accents. Premium retro feel.
                </p>
                <div className="flex gap-2 mt-3 flex-wrap">
                  {!ownsExec && execAvailable && (
                    <button onClick={() => handlePurchase("executive", execPrice)} className="bitos-btn">
                      <Coins className="h-3.5 w-3.5" /> purchase
                    </button>
                  )}
                  {ownsExec && (
                    <button onClick={() => setTheme("executive" as ThemeName)} className="bitos-btn !bg-primary !text-primary-foreground">
                      <Check className="h-3.5 w-3.5" /> owned · apply
                    </button>
                  )}
                  {!ownsExec && (
                    <button onClick={() => { setPreviewing("executive"); setTimeout(() => document.documentElement.classList.add("theme-executive"), 0); setTimeout(() => { document.documentElement.classList.remove("theme-executive"); setPreviewing(null); }, 5000); }} className="bitos-btn">
                      <Eye className="h-3.5 w-3.5" /> preview 5s
                    </button>
                  )}
                  {!execAvailable && !ownsExec && (
                    <span className="text-[10px] font-mono opacity-60 self-center">// unavailable</span>
                  )}
                </div>
                {previewing === "executive" && (
                  <div className="text-[10px] font-mono opacity-60 mt-2">// previewing executive theme...</div>
                )}
              </div>
            </div>
          </div>
        </RetroWindow>

        <RetroWindow title="purchases" subtitle={`${purchases.themes.length} owned`}>
          {purchases.themes.length === 0 ? (
            <div className="py-6 text-center font-mono text-xs opacity-60">// nothing purchased yet</div>
          ) : (
            <ul className="space-y-2">
              {purchases.themes.map((id) => {
                const t = THEMES.find((x) => x.id === id);
                if (!t) return null;
                return (
                  <li key={id} className="flex items-center justify-between p-2 rounded border border-border">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5">
                        {t.swatch.map((c, i) => (
                          <span key={i} className="h-5 w-5 rounded border border-border" style={{ background: c }} />
                        ))}
                      </div>
                      <span className="text-sm">{t.label}</span>
                    </div>
                    <button onClick={() => setTheme(id as ThemeName)} className="bitos-btn !py-1 !px-2 text-xs">apply</button>
                  </li>
                );
              })}
            </ul>
          )}
        </RetroWindow>
      </div>
    </PageShell>
  );
}
