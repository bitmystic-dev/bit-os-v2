import { Menu } from "lucide-react";
import { PowerMenu } from "@/components/PowerMenu";
import { GlobalSearch } from "@/components/GlobalSearch";

export function TopBar({ onMobileMenu }: { onMobileMenu: () => void }) {
  return (
    <header
      className="bitos-window bitos-section-topbar mx-2 sm:mx-3 mt-2 sm:mt-3 flex items-center gap-2 px-2 sm:px-3 py-2 relative z-[40] overflow-visible min-w-0"
      style={{ marginTop: "max(0.5rem, var(--safe-top))" }}
    >
      <button
        onClick={onMobileMenu}
        className="md:hidden bitos-btn !px-2 !py-1.5 shrink-0"
        aria-label="Open menu"
      >
        <Menu className="h-4 w-4" />
      </button>

      <div className="flex-1 min-w-0">
        <GlobalSearch />
      </div>

      <div className="flex items-center shrink-0">
        <PowerMenu />
      </div>
    </header>
  );
}
