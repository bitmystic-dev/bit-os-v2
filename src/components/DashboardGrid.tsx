import { useAuth } from "@/contexts/AuthContext";
import { ClockWidget } from "@/widgets/ClockWidget";
import { TasksWidget } from "@/widgets/TasksWidget";
import { HabitsWidget } from "@/widgets/HabitsWidget";
import { QuoteWidget } from "@/widgets/QuoteWidget";
import { StatsWidget } from "@/widgets/StatsWidget";
import { NotesWidget } from "@/widgets/NotesWidget";
import { ScheduleWidget } from "@/widgets/ScheduleWidget";
import { WeeklyReportWidget } from "@/widgets/WeeklyReportWidget";

export function DashboardGrid() {
  const { user } = useAuth();

  return (
    <div className="space-y-4">
      <div className="bitos-window px-4 py-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-display text-xl sm:text-2xl md:text-3xl text-primary break-words">
          home — welcome back, {user?.displayName || "operator"}
        </h1>
        <span className="font-mono text-[10px] sm:text-xs opacity-70">(dream. build. repeat.)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        <StatsWidget />
        <WeeklyReportWidget />
        <ClockWidget />
        <QuoteWidget />
        <TasksWidget readOnly />
        <ScheduleWidget />
        <HabitsWidget />
        <NotesWidget />
      </div>
    </div>
  );
}
