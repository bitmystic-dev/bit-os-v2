import { useEffect, useState } from "react";
import { useTheme } from "@/contexts/ThemeContext";

const CUSTOM_KEY = "bitos:wallpaper:custom";

export function getCustomWallpaper(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CUSTOM_KEY);
}
export function setCustomWallpaper(url: string | null) {
  if (typeof window === "undefined") return;
  if (url) localStorage.setItem(CUSTOM_KEY, url);
  else localStorage.removeItem(CUSTOM_KEY);
  window.dispatchEvent(new Event("bitos:wallpaper-changed"));
}

export function WallpaperBackground() {
  const { custom } = useTheme();
  const w = custom.wallpaper;
  const [customUrl, setUrl] = useState<string | null>(getCustomWallpaper());

  useEffect(() => {
    const sync = () => setUrl(getCustomWallpaper());
    window.addEventListener("bitos:wallpaper-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("bitos:wallpaper-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      {customUrl ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${customUrl})` }}
        />
      ) : (
        <>
          {w === "aurora" && <div className="absolute inset-0 bitos-aurora" />}
          {w === "grid" && <div className="absolute inset-0 bitos-grid" />}
          {w === "stars" && <div className="absolute inset-0 bitos-stars" />}
          {w === "scanlines" && <div className="absolute inset-0 bitos-scanlines" />}
          {w === "mesh" && <div className="absolute inset-0 bitos-mesh" />}
        </>
      )}
      {/* subtle dark overlay to keep contrast */}
      {customUrl && <div className="absolute inset-0 bg-background/40" />}
    </div>
  );
}
