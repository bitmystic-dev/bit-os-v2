import { jsx, jsxs } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import { P as PageShell } from "./PageShell-CzW4kIw3.js";
import { R as RetroWindow } from "./RetroWindow-BKnFVsyL.js";
import { R as Route, a as useBitStore } from "./router-COnDTqWZ.js";
import { FolderPlus, Trash2, X, Plus, ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";
import "framer-motion";
import "./utils-H80jjgLf.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
import "zustand";
import "firebase/firestore";
import "firebase/app";
import "firebase/auth";
const ACCENTS = ["oklch(0.72 0.2 295)", "oklch(0.75 0.28 330)", "oklch(0.8 0.22 145)", "oklch(0.78 0.18 65)", "oklch(0.7 0.18 0)", "oklch(0.65 0.2 220)"];
function ProjectsPage() {
  const {
    project: pid,
    board: bid
  } = Route.useSearch();
  const projects = useBitStore((s) => s.projects);
  const activeProject = useMemo(() => projects.find((p) => p.id === pid), [projects, pid]);
  if (!activeProject) return /* @__PURE__ */ jsx(ProjectList, {});
  return /* @__PURE__ */ jsx(ProjectDetail, { projectId: activeProject.id, boardId: bid });
}
function ProjectList() {
  const projects = useBitStore((s) => s.projects);
  const addProject = useBitStore((s) => s.addProject);
  const deleteProject = useBitStore((s) => s.deleteProject);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [color, setColor] = useState(ACCENTS[0]);
  const create = () => {
    if (!title.trim()) return;
    addProject({
      title: title.trim(),
      description: desc.trim() || void 0,
      color
    });
    setTitle("");
    setDesc("");
    setOpen(false);
  };
  return /* @__PURE__ */ jsxs(PageShell, { title: "projects", subtitle: "workspaces.exe — create a project, then add kanban boards inside it", children: [
    /* @__PURE__ */ jsx("div", { className: "flex justify-end mb-3", children: /* @__PURE__ */ jsxs("button", { onClick: () => setOpen(true), className: "bitos-btn", children: [
      /* @__PURE__ */ jsx(FolderPlus, { className: "h-4 w-4" }),
      " new project"
    ] }) }),
    projects.length === 0 ? /* @__PURE__ */ jsx(RetroWindow, { title: "empty.workspace", children: /* @__PURE__ */ jsxs("div", { className: "py-8 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "font-mono text-xs opacity-60 mb-2", children: "// no projects yet" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm opacity-80 mb-3", children: "Spin up your first project to start organising boards and tasks." }),
      /* @__PURE__ */ jsxs("button", { onClick: () => setOpen(true), className: "bitos-btn inline-flex", children: [
        /* @__PURE__ */ jsx(FolderPlus, { className: "h-4 w-4" }),
        " create project"
      ] })
    ] }) }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3", children: projects.map((p) => {
      const cardCount = p.boards.reduce((n, b) => n + Object.keys(b.cards).length, 0);
      return /* @__PURE__ */ jsxs(RetroWindow, { title: p.title.toLowerCase(), subtitle: `${p.boards.length} boards · ${cardCount} cards`, children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
          /* @__PURE__ */ jsx("span", { className: "h-10 w-10 rounded-md border border-border shrink-0", style: {
            background: p.color || "var(--color-primary)"
          } }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "text-sm line-clamp-2 opacity-90", children: p.description || "no description" }),
            /* @__PURE__ */ jsxs("p", { className: "mt-1 font-mono text-[10px] opacity-50", children: [
              "created ",
              new Date(p.createdAt).toLocaleDateString()
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsx(Link, { to: "/projects", search: {
            project: p.id
          }, className: "bitos-btn", children: "open →" }),
          /* @__PURE__ */ jsx("button", { onClick: () => {
            if (confirm(`Delete project "${p.title}"?`)) deleteProject(p.id);
          }, className: "opacity-50 hover:opacity-100 hover:text-destructive transition", "aria-label": "Delete project", children: /* @__PURE__ */ jsx(Trash2, { className: "h-3.5 w-3.5" }) })
        ] })
      ] }, p.id);
    }) }),
    open && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[150] bg-background/70 backdrop-blur-sm grid place-items-center p-4", onClick: () => setOpen(false), children: /* @__PURE__ */ jsxs("div", { className: "bitos-window w-full max-w-md", onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxs("div", { className: "bitos-titlebar", children: [
        /* @__PURE__ */ jsx("span", { className: "text-sm", children: "new.project" }),
        /* @__PURE__ */ jsx("button", { onClick: () => setOpen(false), children: /* @__PURE__ */ jsx(X, { className: "h-3.5 w-3.5" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-3", children: [
        /* @__PURE__ */ jsx("input", { autoFocus: true, value: title, onChange: (e) => setTitle(e.target.value), placeholder: "project title…", className: "w-full bg-input border border-border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" }),
        /* @__PURE__ */ jsx("textarea", { value: desc, onChange: (e) => setDesc(e.target.value), placeholder: "short description (optional)", rows: 3, className: "w-full bg-input border border-border rounded-md px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none" }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("div", { className: "text-xs font-mono opacity-70 mb-1.5", children: "accent" }),
          /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-2", children: ACCENTS.map((c) => /* @__PURE__ */ jsx("button", { onClick: () => setColor(c), className: `h-8 w-8 rounded-full border-2 ${color === c ? "border-foreground" : "border-border"}`, style: {
            background: c
          } }, c)) })
        ] }),
        /* @__PURE__ */ jsxs("button", { onClick: create, className: "w-full bitos-btn justify-center !bg-primary !text-primary-foreground !py-2", children: [
          /* @__PURE__ */ jsx(Plus, { className: "h-4 w-4" }),
          " create project"
        ] })
      ] })
    ] }) })
  ] });
}
function ProjectDetail({
  projectId,
  boardId
}) {
  const project = useBitStore((s) => s.projects.find((p) => p.id === projectId));
  const addBoard = useBitStore((s) => s.addBoard);
  const deleteBoard = useBitStore((s) => s.deleteBoard);
  const addColumn = useBitStore((s) => s.addColumn);
  const renameColumn = useBitStore((s) => s.renameColumn);
  const deleteColumn = useBitStore((s) => s.deleteColumn);
  const addCard = useBitStore((s) => s.addCard);
  const updateCard = useBitStore((s) => s.updateCard);
  const deleteCard = useBitStore((s) => s.deleteCard);
  const moveCard = useBitStore((s) => s.moveCard);
  const board = project.boards.find((b) => b.id === boardId) ?? project.boards[0];
  const [composingCol, setComposingCol] = useState(null);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [newColTitle, setNewColTitle] = useState("");
  const [showAddCol, setShowAddCol] = useState(false);
  const [movingCardId, setMovingCardId] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  if (!board) return null;
  const submitCard = (colId) => {
    if (!newCardTitle.trim()) return;
    addCard(projectId, board.id, colId, newCardTitle.trim());
    setNewCardTitle("");
    setComposingCol(null);
  };
  const submitCol = () => {
    if (!newColTitle.trim()) return;
    addColumn(projectId, board.id, newColTitle.trim());
    setNewColTitle("");
    setShowAddCol(false);
  };
  return /* @__PURE__ */ jsxs(PageShell, { title: project.title, subtitle: project.description || "kanban.workspace", action: /* @__PURE__ */ jsxs(Link, { to: "/projects", search: {}, className: "bitos-btn", children: [
    /* @__PURE__ */ jsx(ArrowLeft, { className: "h-3.5 w-3.5" }),
    " back"
  ] }), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 mb-3 overflow-x-auto no-scrollbar", children: [
      project.boards.map((b) => /* @__PURE__ */ jsx(Link, { to: "/projects", search: {
        project: projectId,
        board: b.id
      }, className: `bitos-btn !text-xs shrink-0 ${b.id === board.id ? "!bg-primary !text-primary-foreground" : ""}`, children: b.title }, b.id)),
      /* @__PURE__ */ jsxs("button", { onClick: () => {
        const t = prompt("Board name");
        if (t) addBoard(projectId, t);
      }, className: "bitos-btn !text-xs shrink-0", children: [
        /* @__PURE__ */ jsx(Plus, { className: "h-3 w-3" }),
        " board"
      ] }),
      project.boards.length > 1 && /* @__PURE__ */ jsx("button", { onClick: () => {
        if (confirm(`Delete board "${board.title}"?`)) deleteBoard(projectId, board.id);
      }, className: "bitos-btn !text-xs shrink-0 opacity-60", children: /* @__PURE__ */ jsx(Trash2, { className: "h-3 w-3" }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-3 overflow-x-auto pb-3 -mx-2 px-2 snap-x", children: [
      board.columns.map((col) => {
        const cards = col.cardIds.map((id) => board.cards[id]).filter(Boolean);
        return /* @__PURE__ */ jsx("div", { className: "w-[78vw] sm:w-72 shrink-0 snap-start", onDragOver: (e) => {
          e.preventDefault();
        }, onDrop: (e) => {
          e.preventDefault();
          const cardId = e.dataTransfer.getData("text/cardId");
          if (cardId) {
            const idx = dragOver?.col === col.id ? dragOver.index : cards.length;
            moveCard(projectId, board.id, cardId, col.id, idx);
          }
          setDragOver(null);
        }, children: /* @__PURE__ */ jsxs(RetroWindow, { title: col.title, subtitle: `${cards.length}`, actions: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
          /* @__PURE__ */ jsx("button", { onClick: () => {
            const t = prompt("Rename column", col.title);
            if (t) renameColumn(projectId, board.id, col.id, t);
          }, className: "text-[10px] opacity-60 hover:opacity-100", children: "edit" }),
          /* @__PURE__ */ jsx("button", { onClick: () => {
            if (confirm(`Delete column "${col.title}"?`)) deleteColumn(projectId, board.id, col.id);
          }, className: "opacity-50 hover:opacity-100 hover:text-destructive", children: /* @__PURE__ */ jsx(X, { className: "h-3 w-3" }) })
        ] }), children: [
          /* @__PURE__ */ jsxs("ul", { className: "space-y-2 min-h-12", children: [
            cards.length === 0 && /* @__PURE__ */ jsx("li", { className: "text-[11px] font-mono opacity-40 text-center py-2", children: "// drop cards here" }),
            cards.map((c, idx) => /* @__PURE__ */ jsx("li", { draggable: true, onDragStart: (e) => {
              e.dataTransfer.setData("text/cardId", c.id);
              e.dataTransfer.effectAllowed = "move";
            }, onDragOver: (e) => {
              e.preventDefault();
              setDragOver({
                col: col.id,
                index: idx
              });
            }, className: `group rounded-md border border-border p-2.5 bg-secondary/40 hover:bg-secondary cursor-grab active:cursor-grabbing transition ${dragOver?.col === col.id && dragOver.index === idx ? "ring-2 ring-primary" : ""} ${movingCardId === c.id ? "ring-2 ring-accent" : ""}`, onClick: () => {
              if (movingCardId && movingCardId !== c.id) return;
              if (movingCardId === c.id) setMovingCardId(null);
              else if (window.matchMedia("(pointer: coarse)").matches) setMovingCardId(c.id);
            }, children: /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-2", children: [
              /* @__PURE__ */ jsx("input", { value: c.title, onChange: (e) => updateCard(projectId, board.id, c.id, {
                title: e.target.value
              }), className: "flex-1 bg-transparent text-sm outline-none focus:bg-input rounded px-1 -mx-1" }),
              /* @__PURE__ */ jsx("button", { onClick: (e) => {
                e.stopPropagation();
                deleteCard(projectId, board.id, c.id);
              }, className: "opacity-0 group-hover:opacity-60 hover:!opacity-100", children: /* @__PURE__ */ jsx(X, { className: "h-3 w-3" }) })
            ] }) }, c.id))
          ] }),
          movingCardId && /* @__PURE__ */ jsx("button", { onClick: () => {
            moveCard(projectId, board.id, movingCardId, col.id, cards.length);
            setMovingCardId(null);
          }, className: "mt-2 w-full text-[11px] font-mono border border-dashed border-accent rounded py-1.5 text-accent", children: "↳ move here" }),
          composingCol === col.id ? /* @__PURE__ */ jsxs("div", { className: "mt-2 flex gap-1", children: [
            /* @__PURE__ */ jsx("input", { autoFocus: true, value: newCardTitle, onChange: (e) => setNewCardTitle(e.target.value), onKeyDown: (e) => {
              if (e.key === "Enter") submitCard(col.id);
              if (e.key === "Escape") setComposingCol(null);
            }, placeholder: "card title…", className: "flex-1 text-sm bg-input border border-border rounded-md px-2 py-1 outline-none focus:ring-2 focus:ring-ring min-w-0" }),
            /* @__PURE__ */ jsx("button", { onClick: () => submitCard(col.id), className: "bitos-btn shrink-0", children: /* @__PURE__ */ jsx(Plus, { className: "h-3 w-3" }) })
          ] }) : /* @__PURE__ */ jsxs("button", { onClick: () => {
            setComposingCol(col.id);
            setNewCardTitle("");
          }, className: "mt-2 w-full text-[11px] font-mono opacity-60 hover:opacity-100 border border-dashed border-border rounded py-1.5", children: [
            /* @__PURE__ */ jsx(Plus, { className: "inline h-3 w-3 mr-1" }),
            "add card"
          ] })
        ] }) }, col.id);
      }),
      /* @__PURE__ */ jsx("div", { className: "w-[78vw] sm:w-72 shrink-0 snap-start", children: showAddCol ? /* @__PURE__ */ jsxs("div", { className: "bitos-window p-2 flex gap-1", children: [
        /* @__PURE__ */ jsx("input", { autoFocus: true, value: newColTitle, onChange: (e) => setNewColTitle(e.target.value), onKeyDown: (e) => {
          if (e.key === "Enter") submitCol();
          if (e.key === "Escape") setShowAddCol(false);
        }, placeholder: "column name…", className: "flex-1 text-sm bg-input border border-border rounded-md px-2 py-1 outline-none min-w-0" }),
        /* @__PURE__ */ jsx("button", { onClick: submitCol, className: "bitos-btn shrink-0", children: /* @__PURE__ */ jsx(Plus, { className: "h-3 w-3" }) })
      ] }) : /* @__PURE__ */ jsxs("button", { onClick: () => setShowAddCol(true), className: "w-full h-full min-h-32 rounded-md border border-dashed border-border text-sm font-mono opacity-60 hover:opacity-100", children: [
        /* @__PURE__ */ jsx(Plus, { className: "inline h-3 w-3 mr-1" }),
        " add column"
      ] }) })
    ] })
  ] });
}
export {
  ProjectsPage as component
};
