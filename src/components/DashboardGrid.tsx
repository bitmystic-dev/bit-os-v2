import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import RGL, { Responsive, WidthProvider, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

type Layouts = { [breakpoint: string]: Layout[] };
void RGL;

import { useAuth } from "@/contexts/AuthContext";
import { useBitStore } from "@/lib/store";
import { ClockWidget } from "@/widgets/ClockWidget";
import { TasksWidget } from "@/widgets/TasksWidget";
import { HabitsWidget } from "@/widgets/HabitsWidget";
import { QuoteWidget } from "@/widgets/QuoteWidget";
import { StatsWidget } from "@/widgets/StatsWidget";
import { NotesWidget } from "@/widgets/NotesWidget";
import { ScheduleWidget } from "@/widgets/ScheduleWidget";
import { Lock, Unlock, RotateCcw } from "lucide-react";

const ResponsiveGrid = WidthProvider(Responsive);

type WidgetDef = {
  id: string;
  render: () => ReactElement;
  defaults: { w: number; h: number; minW: number; minH: number };
};

const WIDGETS: WidgetDef[] = [
  { id: "clock",    render: () => <ClockWidget />,         defaults: { w: 4, h: 5, minW: 3, minH: 4 } },
  { id: "stats",    render: () => <StatsWidget />,         defaults: { w: 4, h: 6, minW: 3, minH: 5 } },
  { id: "quote",    render: () => <QuoteWidget />,         defaults: { w: 4, h: 5, minW: 3, minH: 4 } },
  { id: "tasks",    render: () => <TasksWidget readOnly />,defaults: { w: 6, h: 8, minW: 3, minH: 5 } },
  { id: "schedule", render: () => <ScheduleWidget />,      defaults: { w: 6, h: 8, minW: 3, minH: 5 } },
  { id: "habits",   render: () => <HabitsWidget />,        defaults: { w: 6, h: 7, minW: 3, minH: 5 } },
  { id: "notes",    render: () => <NotesWidget />,         defaults: { w: 6, h: 7, minW: 3, minH: 5 } },
];

const COLS = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 } as const;
const BREAKPOINTS = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 } as const;

function buildDefaultLayouts(): Layouts {
  const out: Layouts = { lg: [], md: [], sm: [], xs: [], xxs: [] };
  // pack lg by walking widgets; let RGL compact others
  let x = 0, y = 0, rowH = 0;
  for (const w of WIDGETS) {
    if (x + w.defaults.w > COLS.lg) { x = 0; y += rowH; rowH = 0; }
    out.lg.push({ i: w.id, x, y, w: w.defaults.w, h: w.defaults.h, minW: w.defaults.minW, minH: w.defaults.minH });
    x += w.defaults.w;
    rowH = Math.max(rowH, w.defaults.h);
  }
  // md ~ scale to 10 cols
  out.md = WIDGETS.map((w, i) => ({
    i: w.id, x: 0, y: i * 100, w: Math.min(COLS.md, Math.max(w.defaults.minW, w.defaults.w)),
    h: w.defaults.h, minW: w.defaults.minW, minH: w.defaults.minH,
  }));
  // sm / xs / xxs: each widget takes full width, stacked
  for (const bp of ["sm", "xs", "xxs"] as const) {
    out[bp] = WIDGETS.map((w, i) => ({
      i: w.id, x: 0, y: i * 100, w: COLS[bp], h: w.defaults.h,
      minW: Math.min(w.defaults.minW, COLS[bp]), minH: w.defaults.minH,
    }));
  }
  return out;
}

function mergeLayouts(saved: Partial<Layouts> | undefined): Layouts {
  const base = buildDefaultLayouts();
  if (!saved) return base;
  const out: Layouts = { ...base };
  for (const bp of Object.keys(base) as (keyof Layouts)[]) {
    const savedBp = saved[bp];
    if (!Array.isArray(savedBp)) continue;
    const byId = new Map<string, Layout>(savedBp.map((l: Layout) => [l.i, l]));
    out[bp] = base[bp].map((l: Layout) => {
      const s = byId.get(l.i);
      return s ? { ...l, x: s.x, y: s.y, w: s.w, h: s.h } : l;
    });
  }
  return out;
}

export function DashboardGrid() {
  const { user } = useAuth();
  const settings = useBitStore((s) => s.settings);
  const saveSettings = useBitStore((s) => s.saveSettings);
  const loaded = useBitStore((s) => s.loaded);

  const saved = (settings as any)?.dashboardLayout as Partial<Layouts> | undefined;
  const [layouts, setLayouts] = useState<Layouts>(() => mergeLayouts(saved));
  const [locked, setLocked] = useState(true);
  const firstHydrate = useRef(true);

  // Re-sync once Firestore data loads in (avoid clobbering with default)
  useEffect(() => {
    if (!loaded) return;
    if (!firstHydrate.current) return;
    firstHydrate.current = false;
    setLayouts(mergeLayouts(saved));
  }, [loaded, saved]);

  const handleChange = (_: Layout[], all: Layouts) => {
    setLayouts(all);
    // debounce-ish: only persist when not actively dragging — RGL fires onLayoutChange after drag/resize ends too
    saveSettings({ ...(settings as any), dashboardLayout: all } as any);
  };

  const resetLayout = () => {
    const def = buildDefaultLayouts();
    setLayouts(def);
    saveSettings({ ...(settings as any), dashboardLayout: def } as any);
  };

  const items = useMemo(
    () =>
      WIDGETS.map((w) => (
        <div key={w.id} className="bitos-grid-cell">
          {w.render()}
        </div>
      )),
    [],
  );

  return (
    <div className="space-y-3">
      <div className="bitos-window px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-display text-xl sm:text-2xl md:text-3xl text-primary break-words flex-1 min-w-0">
          home — welcome back, {user?.displayName || "operator"}
        </h1>
        <span className="font-mono text-[10px] sm:text-xs opacity-70 hidden sm:inline">
          (dream. build. repeat.)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocked((v) => !v)}
            className="bitos-btn"
            title={locked ? "Unlock to drag/resize widgets" : "Lock layout"}
          >
            {locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{locked ? "edit" : "done"}</span>
          </button>
          {!locked && (
            <button type="button" onClick={resetLayout} className="bitos-btn" title="Reset layout">
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">reset</span>
            </button>
          )}
        </div>
      </div>

      <div className={locked ? "bitos-grid-locked" : "bitos-grid-edit"}>
        <ResponsiveGrid
          className="layout"
          layouts={layouts}
          breakpoints={BREAKPOINTS as any}
          cols={COLS as any}
          rowHeight={48}
          margin={[12, 12]}
          containerPadding={[0, 0]}
          isDraggable={!locked}
          isResizable={!locked}
          draggableHandle=".bitos-titlebar"
          draggableCancel="button, input, textarea, a"
          compactType="vertical"
          preventCollision={false}
          useCSSTransforms
          measureBeforeMount={false}
          onLayoutChange={handleChange}
          resizeHandles={["se"]}
        >
          {items}
        </ResponsiveGrid>
      </div>
    </div>
  );
}
