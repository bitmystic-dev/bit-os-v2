/**
 * BitOS terminal command parser.
 * Reads commands from /easter-eggs/commands.json (loaded by bitsys store).
 */
import { useBitSys } from "./bitsys";
import { useBitStore } from "./store";

export type CmdResult = { lines: string[]; exit?: boolean; clear?: boolean };

function pad(n: number) { return n.toString().padStart(2, "0"); }
function fmtTs(ts: number) {
  const d = new Date(ts);
  return `[${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]`;
}

export function runCommand(
  raw: string,
  ctx: {
    setTheme: (t: string) => void;
    navigate: (to: string) => void;
    unlockedExecutive: boolean;
  },
): CmdResult {
  const input = raw.trim().toLowerCase();
  if (!input) return { lines: [] };
  const sys = useBitSys.getState();
  const cfg = sys.commandsConfig?.commands as any[] | undefined;
  const def = cfg?.find((c) => c.cmd.toLowerCase() === input);

  // built-ins first
  if (input === "help") {
    const lines = ["byte_sh — available commands:"];
    (cfg ?? []).forEach((c) => lines.push(`  ${c.cmd.padEnd(28)} ${c.desc ? "— " + c.desc : ""}`));
    return { lines };
  }
  if (input === "clear" || input === "cls") return { lines: [], clear: true };
  if (input === "exit") return { lines: ["session closed."], exit: true };
  if (input === "whoami") {
    const uid = useBitStore.getState().userId;
    return { lines: [uid ? `user@bitos:~$ ${uid}` : "guest@bitos"] };
  }
  if (input === "version") {
    return { lines: ["BitOS · byte_sh v1.2 · retro-shell"] };
  }

  if (!def) {
    return { lines: [`byte_sh: command not found: ${raw}`, "type 'help' for commands."] };
  }

  switch (def.type) {
    case "discover": {
      if (def.target === "achievements") {
        useBitSys.getState().discover("achievementsPage");
        if (def.achievement) useBitSys.getState().unlock(def.achievement);
        useBitSys.getState().addLog("ACHIEVEMENTS.SYS DISCOVERED", "unlock");
        return { lines: ["> opening achievements.sys ...", "achievements section now visible in sidebar."] };
      }
      if (def.target === "logs") {
        useBitSys.getState().discover("logsPage");
        if (def.achievement) useBitSys.getState().unlock(def.achievement);
        useBitSys.getState().addLog("LOGS.SYS DISCOVERED", "unlock");
        return { lines: ["> opening logs.sys ...", "system logs unlocked."] };
      }
      return { lines: [`> discovered ${def.target}`] };
    }
    case "theme": {
      if (def.target === "executive" && !ctx.unlockedExecutive && def.cmd === "theme executive") {
        return { lines: ["error: theme locked. try 'unlock executive'."] };
      }
      if (def.cmd === "unlock executive") {
        useBitSys.getState().discover("executiveTheme");
        if (def.achievement) useBitSys.getState().unlock(def.achievement);
        ctx.setTheme("executive");
        useBitSys.getState().addLog("EXECUTIVE THEME UNLOCKED", "unlock");
        return { lines: ["> matte black + chrome engaged.", "theme: executive"] };
      }
      ctx.setTheme(def.target);
      useBitSys.getState().addLog(`THEME → ${def.target.toUpperCase()}`);
      return { lines: [`theme set: ${def.target}`] };
    }
    case "view": {
      if (def.target === "logs") {
        const logs = useBitSys.getState().logs.slice(0, 30);
        if (!logs.length) return { lines: ["logs empty."] };
        return { lines: ["── system logs (latest 30) ──", ...logs.map((l) => `${fmtTs(l.ts)} ${l.text}`)] };
      }
      if (def.target === "achievements") {
        const { defs, achievements } = useBitSys.getState();
        const visible = defs.filter((d) => !d.hidden || achievements[d.id]?.unlocked);
        const out = ["── achievements ──"];
        for (const d of visible) {
          const u = achievements[d.id]?.unlocked ? "[x]" : "[ ]";
          out.push(`${u} ${d.title.padEnd(24)} ${d.desc}`);
        }
        const hiddenLeft = defs.filter((d) => d.hidden && !achievements[d.id]?.unlocked).length;
        if (hiddenLeft) out.push(`+ ${hiddenLeft} hidden achievement${hiddenLeft === 1 ? "" : "s"} remaining...`);
        return { lines: out };
      }
      return { lines: ["nothing to show."] };
    }
    case "nav": {
      ctx.navigate(def.target);
      return { lines: [`> ${def.target}`] };
    }
    case "egg": {
      if (def.achievement) useBitSys.getState().unlock(def.achievement);
      const easter: Record<string, string[]> = {
        "sudo make me a sandwich": ["🥪  okay."],
        "konami":                  ["↑ ↑ ↓ ↓ ← → ← → b a", "+++ cheat enabled (cosmetic) +++"],
        "matrix":                  ["wake up, neo...", "the matrix has you."],
        "rm -rf /":                ["(simulated) deleting / ...", "...just kidding."],
      };
      return { lines: easter[def.cmd] ?? ["..."] };
    }
    case "system": {
      if (def.target === "reset") {
        useBitSys.getState().reset();
        return { lines: ["progress wiped."] };
      }
      return { lines: [`> ${def.cmd}`] };
    }
    default:
      return { lines: [`> ${def.cmd}`] };
  }
}
