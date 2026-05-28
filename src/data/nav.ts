import {
  LayoutDashboard, CalendarCheck, Activity, BookOpen, FolderKanban,
  Settings as SettingsIcon, Bell, UserCog, Trophy, ShoppingBag,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  hint: string;
  soon?: boolean;
};

export const NAV: NavItem[] = [
  { to: "/",            label: "Home",        icon: LayoutDashboard, hint: "dash.exe" },
  { to: "/planner",     label: "Planner",     icon: CalendarCheck,   hint: "schedule" },
  { to: "/reminders",   label: "Reminders",   icon: Bell,            hint: "alarms" },
  { to: "/habits",      label: "Habits",      icon: Activity,        hint: "streaks" },
  { to: "/syllabus",    label: "Syllabus",    icon: BookOpen,        hint: "study" },
  { to: "/projects",    label: "Projects",    icon: FolderKanban,    hint: "kanban" },
  { to: "/achievements",label: "Achievements",icon: Trophy,          hint: "trophies" },
  { to: "/store",       label: "Store",       icon: ShoppingBag,     hint: "shop.sys" },
  { to: "/settings",    label: "Settings",    icon: SettingsIcon,    hint: "config.sys" },
  { to: "/account",     label: "Account",     icon: UserCog,         hint: "credentials" },
];
