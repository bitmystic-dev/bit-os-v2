import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc,
} from "firebase/firestore";
import { PageShell } from "@/components/PageShell";
import { RetroWindow } from "@/components/RetroWindow";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import { getFbDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/syllabus")({
  component: Syllabus,
  head: () => ({ meta: [{ title: "Syllabus — BitOS" }] }),
});

type Course = {
  id: string; code: string; name: string;
  progress: number; next?: string; createdAt: number;
};

function coursesCol(uid: string) {
  return collection(getFbDb(), "users", uid, "courses");
}
function courseDoc(uid: string, id: string) {
  return doc(getFbDb(), "users", uid, "courses", id);
}

function Syllabus() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState({ code: "", name: "", next: "" });

  // Live Firestore listener — updates UI on every remote change.
  useEffect(() => {
    if (!user) return;
    setLoaded(false);
    const unsub = onSnapshot(
      query(coursesCol(user.id), orderBy("createdAt", "asc")),
      (snap) => {
        setCourses(snap.docs.map((d) => d.data() as Course));
        setLoaded(true);
      },
      (e) => { console.error("[syllabus] subscribe failed", e); setLoaded(true); },
    );
    return () => unsub();
  }, [user?.id]);

  const upsert = (c: Course) => {
    if (!user) return;
    void setDoc(courseDoc(user.id, c.id), c, { merge: true });
  };
  const remove = (id: string) => {
    if (!user) return;
    void deleteDoc(courseDoc(user.id, id));
  };
  const add = () => {
    if (!user) return;
    const code = draft.code.trim();
    const name = draft.name.trim();
    if (!code || !name) { toast.error("code + name required"); return; }
    const id = (crypto as any).randomUUID?.() ?? `c_${Date.now()}`;
    upsert({ id, code, name, next: draft.next.trim() || undefined, progress: 0, createdAt: Date.now() });
    setDraft({ code: "", name: "", next: "" });
  };

  return (
    <PageShell title="syllabus" subtitle="study OS · live sync">
      <RetroWindow title="course.new" icon={<Plus className="h-3.5 w-3.5" />}>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
            placeholder="code (e.g. CS-401)"
            className="bg-input border border-border rounded-md px-2 py-1.5 font-mono text-sm"
          />
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="course name"
            className="bg-input border border-border rounded-md px-2 py-1.5 font-mono text-sm sm:col-span-2"
          />
          <button onClick={add} className="bitos-btn">add</button>
        </div>
        <input
          value={draft.next}
          onChange={(e) => setDraft({ ...draft, next: e.target.value })}
          placeholder="next topic (optional)"
          className="mt-2 w-full bg-input border border-border rounded-md px-2 py-1.5 font-mono text-sm"
        />
      </RetroWindow>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
        {!loaded && (
          <RetroWindow title="loading.course">
            <p className="font-mono text-xs opacity-60">syncing courses...</p>
          </RetroWindow>
        )}
        {loaded && courses.length === 0 && (
          <RetroWindow title="empty.course">
            <p className="font-mono text-sm opacity-70">No courses yet. Add one above to begin.</p>
          </RetroWindow>
        )}
        {courses.map((c) => (
          <RetroWindow key={c.id} title={`${c.code.toLowerCase()}.course`} icon={<BookOpen className="h-3.5 w-3.5" />}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-xl">{c.name}</h3>
              <span className="font-mono text-xs opacity-70">{c.progress}%</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${c.progress}%` }} />
            </div>
            {c.next && (
              <p className="mt-3 text-sm opacity-80">
                Next: <span className="text-foreground">{c.next}</span>
              </p>
            )}
            <div className="mt-3 flex items-center gap-2">
              <input
                type="range" min={0} max={100} value={c.progress}
                onChange={(e) => upsert({ ...c, progress: Number(e.target.value) })}
                className="flex-1"
              />
              <button onClick={() => remove(c.id)} className="bitos-btn" title="delete">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </RetroWindow>
        ))}
      </div>
    </PageShell>
  );
}
