/**
 * RetroCloseButton — pixel [X] for closing/deleting/dismissing.
 */
import { cn } from "@/lib/utils";

export function RetroCloseButton({
  onClick,
  className,
  title = "close",
  size = "sm",
}: {
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
  title?: string;
  size?: "xs" | "sm" | "md";
}) {
  const dim = size === "xs" ? "h-4 w-4 text-[9px]" : size === "md" ? "h-6 w-6 text-xs" : "h-5 w-5 text-[10px]";
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={cn(
        "inline-flex items-center justify-center font-display leading-none select-none",
        "bg-[var(--color-secondary)] text-[var(--color-foreground)]",
        "border border-[var(--color-border)]",
        "shadow-[inset_-1px_-1px_0_0_oklch(0_0_0/0.25),inset_1px_1px_0_0_oklch(1_0_0/0.55)]",
        "hover:bg-[var(--color-destructive)] hover:text-[var(--color-destructive-foreground)]",
        "active:shadow-[inset_1px_1px_0_0_oklch(0_0_0/0.3),inset_-1px_-1px_0_0_oklch(1_0_0/0.4)] active:translate-y-px",
        "transition-[background,transform] duration-75",
        "rounded-[2px]",
        dim,
        className,
      )}
    >
      ×
    </button>
  );
}
