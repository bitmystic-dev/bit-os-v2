import { useTheme } from "@/contexts/ThemeContext";

export function WallpaperBackground() {
  const { custom } = useTheme();
  const w = custom.wallpaper;
  if (!w || w === "none") return null;

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      <div className={`absolute inset-0 bitos-${w}`} />
    </div>
  );
}
