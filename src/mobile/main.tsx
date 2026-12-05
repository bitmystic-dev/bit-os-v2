import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MobileApp } from "./MobileApp";
import "../styles.css";
import "./mobile.css";

class StartupErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[BitOS] Mobile app failed to render", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ minHeight: "100dvh", boxSizing: "border-box", padding: 24, background: "#1a0b2e", color: "#fff", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: 24 }}>BitOS couldn’t start</h1>
          <p>The app encountered an error while loading. Your saved data has not been erased.</p>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: 12, background: "#2b1740", borderRadius: 8 }}>
            {this.state.error.message || String(this.state.error)}
          </pre>
          <button onClick={() => window.location.reload()} style={{ padding: "12px 18px", fontSize: 16 }}>
            Retry
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

try {
  const savedTheme = localStorage.getItem("bitos-theme") || "retro";
  if (savedTheme === "dark") document.documentElement.classList.add("dark");
  else if (savedTheme !== "light" && savedTheme !== "system") document.documentElement.classList.add(`theme-${savedTheme}`);
} catch (error) {
  // Storage may be unavailable in some WebView configurations; use the default theme.
  console.warn("[BitOS] Could not read the saved theme", error);
}

const root = document.getElementById("root");
if (!root) throw new Error("BitOS startup failed: the #root element is missing from mobile/index.html");

createRoot(root).render(
  <StrictMode>
    <StartupErrorBoundary>
      <MobileApp />
    </StartupErrorBoundary>
  </StrictMode>,
);
