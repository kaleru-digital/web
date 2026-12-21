#!/usr/bin/env node
// PreToolUse hook exclusivo de qa-reviewer (se registra en su frontmatter).
// El revisor es de solo lectura: en la terminal solo admite comandos que leen o
// compilan. git-guard aplica además la política general de git del proyecto.
// exit 0 = permitir · exit 2 = bloquear.

import { baseName, FD_DUPLICATION, firstNonOption, readStdinJson, splitSegments, tokenize } from "./lib/shell.mjs";

const READ_ONLY_COMMANDS = new Set(["tail", "head", "wc", "ls", "cat", "grep", "echo", "pwd"]);
const READ_ONLY_GIT = new Set(["status", "diff", "log", "show", "blame"]);
const GIT_OPTS_WITH_VALUE = new Set(["-C"]);
// `npm run build` escribe en .next/, que son artefactos de compilación ignorados por git.
const ALLOWED_NPM_SCRIPTS = new Set(["typecheck", "build"]);

function segmentViolation(segment) {
  const tokens = tokenize(segment);
  if (tokens.length === 0) return null;
  const command = baseName(tokens[0]);

  if (command === "git") {
    const sub = firstNonOption(tokens, 1, GIT_OPTS_WITH_VALUE).value;
    if (!READ_ONLY_GIT.has(sub)) return `git ${sub ?? ""}`.trim();
    // diff, log y show escriben a disco con --output.
    return tokens.some((t) => t.startsWith("--output")) ? `git ${sub} --output` : null;
  }
  if (command === "npm") {
    const ok = tokens[1] === "run" && ALLOWED_NPM_SCRIPTS.has(tokens[2]);
    return ok ? null : `npm ${tokens.slice(1).join(" ")}`;
  }
  return READ_ONLY_COMMANDS.has(command) ? null : command;
}

function violation(command) {
  if (command.replace(FD_DUPLICATION, "").includes(">")) return "redirección a archivo";
  for (const segment of splitSegments(command)) {
    const found = segmentViolation(segment);
    if (found) return found;
  }
  return null;
}

async function main() {
  const input = await readStdinJson();
  const command = input?.tool_input?.command;
  if (typeof command !== "string") process.exit(0);

  const found = violation(command);
  if (found) {
    process.stderr.write(
      `qa-reviewer es de solo lectura. Comando no permitido: ${found}. ` +
        "Permitidos: git status/diff/log/show/blame, npm run typecheck, npm run build, tail, head, wc, ls, cat, grep, echo, pwd. " +
        "Si una comprobación lo requiere, anótala en «Qué no he podido verificar».\n",
    );
    process.exit(2);
  }
  process.exit(0);
}

main();
