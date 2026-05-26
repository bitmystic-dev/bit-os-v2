import { jsxs, jsx } from "react/jsx-runtime";
import { useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { u as useAuth } from "./router-COnDTqWZ.js";
import { motion } from "framer-motion";
import { Terminal } from "lucide-react";
import "@tanstack/react-query";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
function SudoPage() {
  const {
    signUp
  } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await signUp(email, password, name);
      navigate({
        to: "/"
      });
    } catch (e2) {
      setErr(e2.message || "Signup failed");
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
          /* @__PURE__ */ jsx("span", { className: "text-sm", children: "auth.shell — sudo" })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] opacity-70", children: "tty0 · root" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-6 sm:p-8", children: [
        /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
          /* @__PURE__ */ jsx("div", { className: "font-display text-4xl text-primary leading-none", children: "sudo://" }),
          /* @__PURE__ */ jsx("div", { className: "font-mono text-xs opacity-70 mt-1 cursor-blink", children: "elevate — provision operator" })
        ] }),
        /* @__PURE__ */ jsxs("form", { onSubmit: submit, className: "space-y-3", children: [
          /* @__PURE__ */ jsxs("label", { className: "block", children: [
            /* @__PURE__ */ jsx("div", { className: "font-mono text-[11px] opacity-70 mb-1", children: "$ display name" }),
            /* @__PURE__ */ jsx("input", { value: name, onChange: (e) => setName(e.target.value), className: "w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring font-mono", placeholder: "operator" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "block", children: [
            /* @__PURE__ */ jsx("div", { className: "font-mono text-[11px] opacity-70 mb-1", children: "$ email" }),
            /* @__PURE__ */ jsx("input", { type: "email", required: true, value: email, onChange: (e) => setEmail(e.target.value), className: "w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring font-mono", placeholder: "you@bitos.dev" })
          ] }),
          /* @__PURE__ */ jsxs("label", { className: "block", children: [
            /* @__PURE__ */ jsx("div", { className: "font-mono text-[11px] opacity-70 mb-1", children: "$ password (min 6)" }),
            /* @__PURE__ */ jsx("input", { type: "password", required: true, minLength: 6, value: password, onChange: (e) => setPassword(e.target.value), className: "w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring font-mono" })
          ] }),
          err && /* @__PURE__ */ jsxs("div", { className: "text-xs font-mono text-destructive bg-destructive/10 border border-destructive/30 rounded px-3 py-2", children: [
            "! ",
            err
          ] }),
          /* @__PURE__ */ jsx("button", { type: "submit", disabled: loading, className: "w-full bitos-btn justify-center !py-2.5 !bg-primary !text-primary-foreground hover:opacity-90 disabled:opacity-50", children: loading ? "provisioning…" : "▸ sudo provision" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-6 text-xs", children: [
          /* @__PURE__ */ jsx("span", { className: "opacity-60", children: "already booted? " }),
          /* @__PURE__ */ jsx(Link, { to: "/login", className: "text-primary hover:underline font-mono", children: "sign in →" })
        ] })
      ] })
    ] })
  ] });
}
export {
  SudoPage as component
};
