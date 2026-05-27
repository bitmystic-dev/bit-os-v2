import { useEffect, useRef, useState, type ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { MobileNav } from "@/components/MobileNav";
import { NotificationSync } from "@/components/NotificationSync";
import { UpdateChecker } from "@/components/UpdateChecker";
import { useBitSys } from "@/lib/bitsys";

function useKonami() {
  const seq = useRef<string[]>([]);
  useEffect(() => {
    const target = ["arrowup","arrowup","arrowdown","arrowdown","arrowleft","arrowright","arrowleft","arrowright","b","a"];
    const handler = (e: KeyboardEvent) => {
      seq.current = [...seq.current, e.key.toLowerCase()].slice(-target.length);
      if (seq.current.join(",") === target.join(",")) {
        useBitSys.getState().unlock("egg_konami");
        useBitSys.getState().addLog("KONAMI CODE TRIGGERED", "egg");
        seq.current = [];
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useKonami();

  return (
    <div className="min-h-screen flex w-full overflow-x-hidden bitos-safe-top bitos-safe-x bitos-safe-bottom">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <div className="flex-1 flex flex-col min-w-0">
        {/* hide topbar on mobile while drawer is open to avoid overlap */}
        <div className={mobileOpen ? "hidden md:block" : "block"}>
          <TopBar onMobileMenu={() => setMobileOpen(true)} />
        </div>
        <main className="flex-1 p-2 sm:p-3 min-w-0">{children}</main>
      </div>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <NotificationSync />
      <UpdateChecker />
    </div>
  );
}
