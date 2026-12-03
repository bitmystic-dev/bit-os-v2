import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MobileApp } from "./MobileApp";
import "../styles.css";
import "./mobile.css";

const savedTheme = localStorage.getItem("bitos-theme") || "retro";
if (savedTheme === "dark") document.documentElement.classList.add("dark");
else if (savedTheme !== "light" && savedTheme !== "system") document.documentElement.classList.add(`theme-${savedTheme}`);

createRoot(document.getElementById("root")!).render(<StrictMode><MobileApp /></StrictMode>);
