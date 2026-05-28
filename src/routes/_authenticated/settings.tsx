import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { SystemLogsDialog } from "@/components/SystemLogsDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme, THEMES, WALLPAPERS, type ThemeName, type Wallpaper, type SectionColorKey } from "@/contexts/ThemeContext";
import { useBitSys } from "@/lib/bitsys";
import { ScrollText, Lock } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/settings")({
  component: Settings,
  head: () => ({ meta: [{ title: "Settings — BitOS" }] }),
});

const ACCENTS = ["oklch(0.72 0.2 295)", "oklch(0.75 0.28 330)", "oklch(0.8 0.22 145)", "oklch(0.78 0.18 65)", "oklch(0.7 0.18 0)", "oklch(0.65 0.2 220)"];

const SECTION_FIELDS: { key: SectionColorKey; label: string; hint: string }[] = [
  { key: "topbar", label: "Topbar", hint: "header bar" },
  { key: "sidebar", label: "Sidebar", hint: "left nav" },
  { key: "widgetTitle", label: "Widget title", hint: "titlebar" },
  { key: "widgetBody", label: "Widget body", hint: "card bg" },
  { key: "widgetBorder", label: "Widget border", hint: "outline" },
  { key: "button", label: "Button", hint: "default" },
  { key: "hover", label: "Hover", hint: "hover state" },
  { key: "focus", label: "Focus ring", hint: "focus state" },
  { key: "scrollbar", label: "Scrollbar", hint: "thumb" },
  { key: "plannerAccent", label: "Planner accent", hint: "highlights" },
  { key: "reminderAccent", label: "Reminder accent", hint: "alarms" },
  { key: "studyAccent", label: "Study accent", hint: "syllabus" },
];

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function HexInput({ value, onChange }: { value: string; onChange: (v: string | null) => void }) {
  const [draft, setDraft] = useState(value ?? "");
  const valid = !draft || HEX_RE.test(draft.trim());
  return (
    <div className="flex items-center gap-2">
      <input type="color" value={HEX_RE.test(draft) ? draft : "#7c3aed"}
        onChange={(e) => { setDraft(e.target.value); onChange(e.target.value); }}
        className="h-8 w-8 rounded border border-border bg-transparent cursor-pointer shrink-0" aria-label="Pick color" />
      <input type="text" value={draft} placeholder="#7c3aed"
        onChange={(e) => { const v = e.target.value; setDraft(v); if (!v.trim()) onChange(null); else if (HEX_RE.test(v.trim())) onChange(v.trim()); }}
        className={`flex-1 min-w-0 bitos-btn !py-1 !px-2 font-mono text-xs ${!valid ? "!border-destructive" : ""}`} />
      {value && (<button onClick={() => { setDraft(""); onChange(null); }} className="text-[10px] font-mono opacity-60 hover:opacity-100 shrink-0">×</button>)}
    </div>
  );
}

function Settings() {
  const { user, signOut } = useAuth();
  const { theme, setTheme, custom, setCustom, setSectionColor, reset } = useTheme();
  const ownsTheme = useBitSys((s) => s.ownsTheme);
  const [logsOpen, setLogsOpen] = useState(false);

  return (
    <PageShell title="settings" subtitle="config.sys">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <RetroWindow title="appearance.themes">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {THEMES.map((t) => {
              const locked = t.purchasable && !ownsTheme(t.id);
              return (
                <button
                  key={t.id}
                  onClick={() => !locked && setTheme(t.id as ThemeName)}
                  disabled={locked}
                  className={`text-left rounded-md border p-3 hover:border-primary transition relative ${theme === t.id ? "border-primary ring-2 ring-ring" : "border-border"} ${locked ? "opacity-60 cursor-not-allowed" : ""}`}
                  title={locked ? "Purchase from Store" : ""}
                >
                  <div className="flex gap-1 mb-2">
                    {t.swatch.map((c, i) => (
                      <span key={i} className="h-5 w-5 rounded-full border border-border" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="text-sm flex items-center gap-1">
                    {t.label}
                    {locked && <Lock className="h-3 w-3 opacity-70" />}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] font-mono opacity-60">Locked themes unlock via <Link to="/store" className="underline">store.sys</Link>.</p>
        </RetroWindow>

        <RetroWindow title="appearance.wallpaper">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {WALLPAPERS.map((w) => (
              <button key={w.id} onClick={() => setCustom({ wallpaper: w.id as Wallpaper })}
                className={`group relative aspect-video rounded-md overflow-hidden border ${custom.wallpaper === w.id ? "border-primary ring-2 ring-ring" : "border-border"}`}>
                <div className={`absolute inset-0 bitos-${w.id}`} />
                <div className="absolute inset-x-0 bottom-0 bg-background/80 text-xs px-2 py-1 font-mono">{w.label}</div>
              </button>
            ))}
          </div>
        </RetroWindow>

        <RetroWindow title="appearance.accent">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCustom({ accent: null })}
              className={`h-9 w-9 rounded-full border-2 ${!custom.accent ? "border-foreground" : "border-border"}`}
              style={{ background: "conic-gradient(red,orange,yellow,green,cyan,blue,violet,red)" }} title="Theme default" />
            {ACCENTS.map((c) => (
              <button key={c} onClick={() => setCustom({ accent: c })}
                className={`h-9 w-9 rounded-full border-2 ${custom.accent === c ? "border-foreground" : "border-border"}`} style={{ background: c }} />
            ))}
          </div>
        </RetroWindow>

        <RetroWindow title="appearance.custom">
          <div className="space-y-4">
            <label className="block">
              <div className="flex justify-between text-sm mb-1"><span>Border radius</span><span className="font-mono text-xs opacity-70">{custom.radius}px</span></div>
              <input type="range" min={0} max={24} value={custom.radius} onChange={(e) => setCustom({ radius: Number(e.target.value) })} className="w-full" />
            </label>
            <label className="block">
              <div className="flex justify-between text-sm mb-1"><span>Background blur</span><span className="font-mono text-xs opacity-70">{custom.blur}px</span></div>
              <input type="range" min={0} max={40} value={custom.blur} onChange={(e) => setCustom({ blur: Number(e.target.value) })} className="w-full" />
            </label>
            <label className="block">
              <div className="flex justify-between text-sm mb-1"><span>Window opacity</span><span className="font-mono text-xs opacity-70">{custom.opacity}%</span></div>
              <input type="range" min={40} max={100} value={custom.opacity} onChange={(e) => setCustom({ opacity: Number(e.target.value) })} className="w-full" />
            </label>
            <div>
              <div className="text-sm mb-1">Density</div>
              <div className="flex gap-2">
                {(["compact", "comfy", "spacious"] as const).map((d) => (
                  <button key={d} onClick={() => setCustom({ density: d })} className={`bitos-btn ${custom.density === d ? "!bg-primary !text-primary-foreground" : ""}`}>{d}</button>
                ))}
              </div>
            </div>
            <button onClick={reset} className="bitos-btn">reset to defaults</button>
          </div>
        </RetroWindow>

        <RetroWindow title="system.logs" className="lg:col-span-2">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-xs opacity-80 font-mono">View the rolling syslog for rewards, purchases, unlocks and errors.</p>
            <button onClick={() => setLogsOpen(true)} className="bitos-btn">
              <ScrollText className="h-4 w-4" /> view system logs
            </button>
          </div>
        </RetroWindow>

        <RetroWindow title="appearance.section-colors" className="lg:col-span-2">
          <p className="text-[11px] font-mono opacity-70 mb-3">Per-section HEX colors. Synced through Firebase.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-3">
            {SECTION_FIELDS.map((f) => (
              <div key={f.key} className="space-y-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm">{f.label}</span>
                  <span className="text-[10px] font-mono opacity-50">{f.hint}</span>
                </div>
                <HexInput value={custom.sectionColors?.[f.key] ?? ""} onChange={(v) => setSectionColor(f.key, v)} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => setCustom({ sectionColors: {} })} className="bitos-btn">clear all section colors</button>
          </div>
        </RetroWindow>

        <RetroWindow title="account" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-accent border border-border" />
            <div className="flex-1 min-w-0">
              <div className="font-display text-xl truncate">{user?.displayName || "operator"}</div>
              <div className="text-xs font-mono opacity-70 truncate">{user?.email}</div>
            </div>
            <button onClick={signOut} className="bitos-btn">sign out</button>
          </div>
        </RetroWindow>
      </div>
      <SystemLogsDialog open={logsOpen} onClose={() => setLogsOpen(false)} />
    </PageShell>
  );
}
