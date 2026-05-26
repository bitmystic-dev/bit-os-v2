import { jsxs, jsx } from "react/jsx-runtime";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { u as useAuth } from "./router-COnDTqWZ.js";
import { motion } from "framer-motion";
import { Terminal } from "lucide-react";
import "@tanstack/react-query";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
function LoginPage() {
  const {
    signIn
  } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await signIn(email, password, remember);
      navigate({
        to: "/"
      });
    } catch (e2) {
      setErr(e2.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen flex items-center justify-center p-4 relative overflow-hidden", children: [
    /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-aurora -z-10" }),
    /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bitos-scanlines opacity-20 pointer-events-none" }),
    /* @__PURE__ */ jsxs(motion.div, { initial: {
      opacity: 0,
      y: 20,
      scale: 0.96
    }, animate: {
      opacity: 1,
      y: 0,
      scale: 1
    }, transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1]
    }, className: "bitos-window w-full max-w-md relative", children: [
      /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxs("span", { className: "bitos-titlebar-dots", children: [
            /* @__PURE__ */ jsx("span", { className: "bitos-dot", style: {
              background: "#ff5f57"
            } }),
            /* @__PURE__ */ jsx("span", { className: "bitos-dot", style: {
              background: "#febc2e"
            } }),
            /* @__PURE__ */ jsx("span", { className: "bitos-dot", style: {
              background: "#28c840"
            } })
          ] }),
          /* @__PURE__ */ jsx(Terminal, { className: "h-3.5 w-3.5" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm", children: "auth.shell — login" })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] opacity-70", children: "tty0" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-6 sm:p-8", children: [
        /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
          /* @__PURE__ */ jsx("div", { className: "font-display text-4xl text-primary leading-none", children: "BitOS://" }),
          /* @__PURE__ */ jsx("div", { className: "font-mono text-xs opacity-70 mt-1 cursor-blink", children: "authenticate operator" })
        ] }),
        /* @__PURE__ */ jsxs("form", { onSubmit: submit, className: "space-y-3", children: [
          /* @__PURE__ */ jsxs("label", { className: "block", children: [
            /* @__PURE__ */ jsx("div", { className: "font-mono text-[11px] opacity-70 mb-1", children: "$ email" }),
            /* @__PURE__ */ jsx("input", { type: "email", required: true, autoFocus: true, value: email, onChange: (e) => setEmail(e.target.value), className: "w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring font-mono", placeholder: "operator@bitos.dev" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "block", children: [
            /* @__PURE__ */ jsx("div", { className: "font-mono text-[11px] opacity-70 mb-1", children: "$ password" }),
            /* @__PURE__ */ jsx("input", { type: "password", required: true, value: password, onChange: (e) => setPassword(e.target.value), className: "w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring font-mono", placeholder: "••••••••" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 text-xs font-mono opacity-80 select-none cursor-pointer", children: [
            /* @__PURE__ */ jsx("input", { type: "checkbox", checked: remember, onChange: (e) => setRemember(e.target.checked), className: "h-3.5 w-3.5 accent-primary" }),
            /* @__PURE__ */ jsx("span", { children: "remember this terminal" })
          ] }),
          err && /* @__PURE__ */ jsxs("div", { className: "text-xs font-mono text-destructive bg-destructive/10 border border-destructive/30 rounded px-3 py-2", children: [
            "! ",
            err
          ] }),
          /* @__PURE__ */ jsx("button", { type: "submit", disabled: loading, className: "w-full bitos-btn justify-center !py-2.5 !bg-primary !text-primary-foreground hover:opacity-90 disabled:opacity-50", children: loading ? "authenticating…" : "▸ sign in" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-6 text-[10px] font-mono opacity-50 leading-relaxed", children: 'session persists across reboots only when "remember this terminal" is checked · stored locally on this device' })
      ] })
    ] })
  ] });
}
export {
  LoginPage as component
};
