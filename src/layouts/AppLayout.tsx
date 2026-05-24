import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { MobileNav } from "@/components/MobileNav";
import { NotificationSync } from "@/components/NotificationSync";
import { UpdateModal } from "@/components/UpdateModal";
import { WhatsNewModal } from "@/components/WhatsNewModal";
import { PlayerProvider } from "@/lib/music/player";
import { useBitStore } from "@/lib/store";
import { BootScreen } from "@/components/BootScreen";

export function AppLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const loaded = useBitStore((s) => s.loaded);

  return (
    <PlayerProvider>
      {!loaded && <BootScreen stage="syncing workspace" />}
      <div className="min-h-screen flex w-full overflow-x-hidden">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
        <div className="flex-1 flex flex-col min-w-0">
          <div className={mobileOpen ? "hidden md:block" : "block"}>
            <TopBar onMobileMenu={() => setMobileOpen(true)} />
          </div>
          <main className="flex-1 p-2 sm:p-3 min-w-0">{children}</main>
        </div>
        <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
        <NotificationSync />
        <UpdateModal />
        <WhatsNewModal />
      </div>
    </PlayerProvider>
  );
}
