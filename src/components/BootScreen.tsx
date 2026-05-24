import { RetroWindow } from "@/components/RetroWindow";

export function BootScreen({ stage = "booting" }: { stage?: string }) {
  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-sm">
        <RetroWindow title="bitos.boot">
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="font-display text-4xl text-primary tracking-widest">BitOS</div>
            <div className="w-full h-1 bg-muted rounded overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_100%] animate-[bitos-boot_1.2s_linear_infinite]" />
            </div>
            <div className="font-mono text-[11px] opacity-70 lowercase">{stage}…</div>
          </div>
        </RetroWindow>
      </div>
      <style>{`@keyframes bitos-boot { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
    </div>
  );
}
