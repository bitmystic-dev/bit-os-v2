import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Terminal } from "lucide-react";

import { NAV } from "@/data/nav";
import { cn } from "@/lib/utils";
import { useBitSys } from "@/lib/bitsys";

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = useRouterState({
    select: (s) => s.location.pathname,
  });
  const discoveries = useBitSys((s) => s.discoveries);
  const items = NAV.filter((n) => !n.hidden || discoveries[n.hidden]);

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col bitos-window bitos-section-sidebar m-3 mr-0 sticky top-3 h-[calc(100vh-1.5rem)] transition-[width] duration-300 min-h-0",
        collapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      {/* TITLEBAR / BRAND */}
      <div className="bitos-titlebar shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="bitos-titlebar-dots shrink-0">
            <span className="bitos-dot" style={{ background: "#ff5f57" }} />
            <span className="bitos-dot" style={{ background: "#febc2e" }} />
            <span className="bitos-dot" style={{ background: "#28c840" }} />
          </span>

          {collapsed ? (
            <Terminal className="h-4 w-4 ml-0.5 opacity-90 shrink-0" />
          ) : (
            <span className="text-sm tracking-widest truncate">BitOS://</span>
          )}
        </div>

        <button
          onClick={onToggle}
          className="text-xs opacity-80 hover:opacity-100 transition-opacity shrink-0 ml-1"
          aria-label="Toggle sidebar"
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>

      {/* COLLAPSED BRAND BADGE */}
      {collapsed && (
        <div className="px-2 pt-2 pb-1 flex justify-center">
          <span className="font-display text-[10px] tracking-[0.18em] opacity-70">BITOS</span>
        </div>
      )}

      {/* NAVIGATION */}
      <nav className="p-2 flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {items.map((item) => {
            const active = pathname === item.to;
            const Icon = item.icon;

            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors duration-150",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-secondary text-foreground/85",
                    collapsed && "justify-center"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-md bg-primary -z-10"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}

                  <Icon className="h-4 w-4 shrink-0" />

                  {!collapsed && (
                    <span className="flex-1 flex items-baseline justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        {item.label}
                        {item.soon && (
                          <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-accent text-accent-foreground leading-none">
                            SOON
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] uppercase opacity-50 font-mono">
                        {item.hint}
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* TERMINAL FOOTER */}
      <div
        className="p-3 border-t border-border min-h-[58px] flex items-center shrink-0"
        style={{ paddingBottom: "max(0.75rem, var(--safe-bottom))" }}
      >
        {collapsed ? (
          <span
            className="h-2 w-2 rounded-full mx-auto bg-primary"
            style={{ boxShadow: "0 0 8px var(--primary)" }}
          />
        ) : (
          <div className="font-mono text-[11px] leading-tight text-foreground/75 overflow-hidden whitespace-nowrap w-full">
            <div className="flex items-center overflow-hidden">
              <span className="terminal-typing">root@bit-os:~# whos</span>
            </div>
            <div className="terminal-result opacity-80 pl-[10px]">
              Sai Pranav (a.k.a BitMystic)
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
