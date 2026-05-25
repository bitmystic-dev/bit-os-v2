import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Trash2, Plus, Play } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { useAuth } from "@/contexts/AuthContext";
import {
  useReminders, BUNDLED_SOUNDS, nextFire, playSound, type Reminder, type RepeatMode,
} from "@/lib/reminders";
import { ensurePermission } from "@/lib/notifications";

export const Route = createFileRoute("/_authenticated/reminders")({
  component: Reminders,
  head: () => ({ meta: [{ title: "Reminders — BitOS" }] }),
});

const REPEATS: { id: RepeatMode; label: string }[] = [
  { id: "none", label: "Once" },
  { id: "daily", label: "Daily" },
  { id: "weekdays", label: "Weekdays" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

function Reminders() {
  const { user } = useAuth();
  const reminders = useReminders((s) => s.reminders);
  const hydrate = useReminders((s) => s.hydrate);
  const upsert = useReminders((s) => s.upsert);
  const remove = useReminders((s) => s.remove);
  const toggle = useReminders((s) => s.toggle);
  const [editing, setEditing] = useState<Reminder | null>(null);

  useEffect(() => { hydrate(user?.uid ?? null); }, [user?.uid, hydrate]);

  const blank = (): Reminder => ({
    id: crypto.randomUUID(),
    title: "",
    note: "",
    date: new Date().toISOString().slice(0, 10),
    time: "09:00",
    repeat: "none",
    sound: "tone-chime",
    enabled: true,
    createdAt: Date.now(),
  });

  return (
    <PageShell title="reminders" subtitle="alarms · scheduled · synced">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <RetroWindow title="reminders.list" className="lg:col-span-2">
          <div className="flex justify-between items-center mb-3">
            <button
              className="bitos-btn !bg-primary !text-primary-foreground"
              onClick={async () => { await ensurePermission(); setEditing(blank()); }}
            >
              <Plus className="h-4 w-4" /> New Reminder
            </button>
            <span className="text-xs opacity-60 font-mono">{reminders.length} total</span>
          </div>
          {reminders.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs opacity-60">// no reminders yet</div>
          ) : (
            <ul className="space-y-2">
              {reminders.map((r) => {
                const next = nextFire(r);
                return (
                  <li key={r.id} className={`rounded-md border border-border p-3 flex items-center gap-3 ${r.enabled ? "" : "opacity-50"}`}>
                    <Bell className={`h-5 w-5 shrink-0 ${r.enabled ? "text-primary" : ""}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{r.title || "Untitled"}</div>
                      <div className="text-[11px] font-mono opacity-70 truncate">
                        {r.date} · {r.time} · {r.repeat}
                        {next && r.enabled && ` · next ${next.toLocaleString()}`}
                      </div>
                    </div>
                    <button className="bitos-btn !p-2" onClick={() => toggle(r.id)} title="Toggle">
                      <span className={`block h-2 w-2 rounded-full ${r.enabled ? "bg-primary" : "bg-muted-foreground"}`} />
                    </button>
                    <button className="bitos-btn !p-2" onClick={() => setEditing(r)}>Edit</button>
                    <button className="bitos-btn !p-2" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4" /></button>
                  </li>
                );
              })}
            </ul>
          )}
        </RetroWindow>

        <RetroWindow title={editing ? "reminder.edit" : "reminder.info"}>
          {editing ? (
            <Editor
              key={editing.id}
              value={editing}
              onSave={(r) => { upsert(r); setEditing(null); }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <div className="text-sm space-y-2 font-mono opacity-80">
              <p>Tap "New Reminder" to schedule an alarm.</p>
              <p>On Android, reminders fire as system notifications even when the app is closed.</p>
              <p className="text-xs opacity-60">Repeat options: once, daily, weekdays, weekly, monthly.</p>
            </div>
          )}
        </RetroWindow>
      </div>
    </PageShell>
  );
}

function Editor({ value, onSave, onCancel }: { value: Reminder; onSave: (r: Reminder) => void; onCancel: () => void }) {
  const [r, setR] = useState<Reminder>(value);
  const upd = (p: Partial<Reminder>) => setR((x) => ({ ...x, ...p }));

  const onPickCustom = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => upd({ sound: "custom:" + (reader.result as string) });
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3 text-sm">
      <label className="block">
        <div className="text-xs opacity-70 mb-1">Title</div>
        <input className="w-full rounded-md border border-border bg-input px-2 py-1.5"
          value={r.title} onChange={(e) => upd({ title: e.target.value })} placeholder="Drink water" />
      </label>
      <label className="block">
        <div className="text-xs opacity-70 mb-1">Note</div>
        <input className="w-full rounded-md border border-border bg-input px-2 py-1.5"
          value={r.note} onChange={(e) => upd({ note: e.target.value })} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <div className="text-xs opacity-70 mb-1">Date</div>
          <input type="date" className="w-full rounded-md border border-border bg-input px-2 py-1.5"
            value={r.date} onChange={(e) => upd({ date: e.target.value })} />
        </label>
        <label className="block">
          <div className="text-xs opacity-70 mb-1">Time</div>
          <input type="time" className="w-full rounded-md border border-border bg-input px-2 py-1.5"
            value={r.time} onChange={(e) => upd({ time: e.target.value })} />
        </label>
      </div>
      <label className="block">
        <div className="text-xs opacity-70 mb-1">Repeat</div>
        <select className="w-full rounded-md border border-border bg-input px-2 py-1.5"
          value={r.repeat} onChange={(e) => upd({ repeat: e.target.value as RepeatMode })}>
          {REPEATS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
      </label>
      <div>
        <div className="text-xs opacity-70 mb-1">Sound</div>
        <div className="flex flex-wrap gap-1">
          {BUNDLED_SOUNDS.map((s) => (
            <button key={s.id} type="button"
              onClick={() => upd({ sound: s.id })}
              className={`bitos-btn !text-xs ${r.sound === s.id ? "!bg-primary !text-primary-foreground" : ""}`}>
              {s.label}
            </button>
          ))}
          <button type="button" className="bitos-btn !text-xs !p-2"
            onClick={() => playSound(r.sound)} title="Preview"><Play className="h-3 w-3" /></button>
        </div>
        <label className="mt-2 block">
          <div className="text-[10px] opacity-60 font-mono">Or pick from device:</div>
          <input type="file" accept="audio/*" className="text-xs mt-1"
            onChange={(e) => e.target.files?.[0] && onPickCustom(e.target.files[0])} />
          {r.sound.startsWith("custom:") && <div className="text-[10px] mt-1 text-primary">✓ Custom sound loaded</div>}
        </label>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={r.enabled} onChange={(e) => upd({ enabled: e.target.checked })} />
        <span className="text-sm">Enabled</span>
      </label>
      <div className="flex gap-2 pt-2">
        <button className="bitos-btn !bg-primary !text-primary-foreground flex-1"
          disabled={!r.title.trim()} onClick={() => onSave(r)}>Save</button>
        <button className="bitos-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
