import { useEffect, useState } from "react";

export function SplashScreen({ visible }: { visible: boolean }) {
  const [render, setRender] = useState(visible);

  useEffect(() => {
    if (visible) {
      setRender(true);
      return;
    }
    const t = setTimeout(() => setRender(false), 320);
    return () => clearTimeout(t);
  }, [visible]);

  if (!render) return null;

  return (
    <div
      aria-hidden
      style={{ background: "#1a0b2e" }}
      className={`fixed inset-0 z-[9999] flex items-center justify-center transition-opacity duration-300 ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className="h-10 w-10 rounded-full border-2 border-white/15 border-t-white/85 animate-spin"
        style={{ animationDuration: "0.85s" }}
      />
    </div>
  );
}
