import {
  LayoutDashboard, CalendarCheck, Activity, BookOpen, FolderKanban,
  Code2, Sparkles, Settings as SettingsIcon, Bell, UserCog,
  Trophy, ScrollText,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  hint: string;
  soon?: boolean;
  hidden?: "achievementsPage" | "logsPage";
};

export const NAV: NavItem[] = [
  { to: "/",            label: "Home",        icon: LayoutDashboard, hint: "dash.exe" },
  { to: "/planner",     label: "Planner",     icon: CalendarCheck,   hint: "schedule" },
  { to: "/reminders",   label: "Reminders",   icon: Bell,            hint: "alarms" },
  { to: "/habits",      label: "Habits",      icon: Activity,        hint: "streaks" },
  { to: "/syllabus",    label: "Syllabus",    icon: BookOpen,        hint: "study" },
  { to: "/projects",    label: "Projects",    icon: FolderKanban,    hint: "kanban" },
  { to: "/code",        label: "Code",        icon: Code2,           hint: "workspace" },
  { to: "/achievements",label: "Achievements",icon: Trophy,          hint: "trophies", hidden: "achievementsPage" },
  { to: "/logs",        label: "Logs",        icon: ScrollText,      hint: "syslog",   hidden: "logsPage" },
  { to: "/inspiration", label: "Inspiration", icon: Sparkles,        hint: "muse", soon: true },
  { to: "/settings",    label: "Settings",    icon: SettingsIcon,    hint: "config.sys" },
  { to: "/account",     label: "Account",     icon: UserCog,         hint: "credentials" },
];
