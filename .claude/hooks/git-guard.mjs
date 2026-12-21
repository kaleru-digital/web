#!/usr/bin/env node
// PreToolUse hook con la política de git del proyecto (AGENTS.md §6):
//   · Commits (y lo que crea o reescribe commits): requieren consentimiento del usuario → "ask".
//   · Repositorio remoto (push, pull, fetch, gh…): nunca; de eso se encarga el usuario → bloqueo.
//   · Todo lo demás (add, branch, checkout, stash, diff…): permitido.
// Salida: exit 0 = permitir · JSON permissionDecision "ask" = preguntar · exit 2 = bloquear.

import { spawnSync } from "node:child_process";
import { baseName, editedPath, FD_DUPLICATION, firstNonOption, invokes, readStdinJson, splitSegments, tokenize, unescape } from "./lib/shell.mjs";

const COMMIT_COMMANDS = new Set([
  "commit", "merge", "rebase", "cherry-pick", "revert", "am", "commit-tree",
  "filter-branch", "fast-import", "notes", "subtree", "update-ref", "replace", "svn",
]);
const REMOTE_COMMANDS = new Set([
  "push", "pull", "fetch", "clone", "ls-remote", "send-email",
  "send-pack", "fetch-pack", "http-fetch", "http-push", "imap-send", "request-pull",
]);
// Subcomandos de solo consulta local dentro de comandos que, en general, hablan con el remoto.
const LOCAL_SUBCOMMANDS = {
  remote: new Set([undefined, "get-url"]), // `git remote`, `git remote -v`
  submodule: new Set([undefined, "status"]),
  lfs: new Set(["status", "ls-files", "env", "version"]),
};
const GIT_OPTS_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env"]);
// Opciones globales que permiten redefinir alias o ejecutar comandos, saltándose esta política.
const POLICY_BYPASS_OPTS = /^(-c|--config-env|--exec-path)(=|$)/;
// Variables de entorno con las que git acepta configuración (y por tanto alias) al vuelo.
const CONFIG_ENV_VARS = /\bGIT_CONFIG_(COUNT|KEY_\d+|VALUE_\d+|PARAMETERS|GLOBAL|SYSTEM)\b/;
const ALIAS_DEPTH_LIMIT = 3;
// git invocado desde código en línea (`node -e "execSync('git commit')"`, `execFileSync('git', ['push'])`),
// que el análisis por palabras no ve porque `git` va pegado a comillas o paréntesis.
const EMBEDDED_GIT = [/\bgit(?:\.exe)?\s+([a-z][a-z-]*)/gi, /\bgit(?:\.exe)?["']\s*,\s*\[\s*["']([a-z][a-z-]*)/gi];
const NULL_DEVICE = /\d?>\s*(\/dev\/null|NUL|\$null)\b/gi;

const VARIABLE_OR_ALIAS_TO_GIT = /=(git|gh)(\.exe)?$/i;
const GIT_DIR = /(^|[\\/])\.git([\\/]|$)/i;
const FILE_WRITING_COMMANDS = new Set([
  "rm", "rmdir", "mv", "cp", "tee", "touch", "del", "erase", "move", "copy",
  "remove-item", "move-item", "copy-item", "rename-item", "new-item", "set-content", "add-content", "out-file",
]);

const DENY = "deny";
const ASK = "ask";

let aliasCache;
/** Alias de git del usuario (`alias.ci = commit`), para que no sirvan de atajo. */
function gitAliases() {
  if (aliasCache) return aliasCache;
  aliasCache = new Map();
  const r = spawnSync("git", ["config", "--get-regexp", "^alias\\."], { encoding: "utf8" });
  for (const line of (r.stdout ?? "").split("\n")) {
    const match = line.match(/^alias\.(\S+)\s+(.*)$/);
    if (match) aliasCache.set(match[1], match[2].trim());
  }
  return aliasCache;
}

function classifyGitSubcommand(sub, args, depth = 0) {
  if (COMMIT_COMMANDS.has(sub)) return { decision: ASK, reason: `git ${sub} crea o reescribe commits` };
  if (REMOTE_COMMANDS.has(sub)) return { decision: DENY, reason: `git ${sub} interactúa con el repositorio remoto` };

  if (sub in LOCAL_SUBCOMMANDS) {
    const action = firstNonOption(args, 0).value;
    return LOCAL_SUBCOMMANDS[sub].has(action) ? null : { decision: DENY, reason: `git ${sub} ${action} puede interactuar con el remoto` };
  }
  if (sub === "archive" && args.some((t) => t.startsWith("--remote"))) {
    return { decision: DENY, reason: "git archive --remote interactúa con el repositorio remoto" };
  }
  // Un alias definido en este mismo comando aún no existe cuando el hook lo evalúa.
  if (sub === "config" && args.some((t) => /^(alias\.|include)/i.test(t))) {
    return { decision: ASK, reason: "git config define un alias o un include que podría crear commits" };
  }

  const alias = gitAliases().get(sub);
  if (alias !== undefined) {
    if (alias.startsWith("!")) return { decision: ASK, reason: `el alias git ${sub} ejecuta un comando de shell` };
    if (depth >= ALIAS_DEPTH_LIMIT) return { decision: ASK, reason: `alias git ${sub} demasiado anidado` };
    const aliasTokens = alias.split(/\s+/);
    const aliasSub = firstNonOption(aliasTokens, 0, GIT_OPTS_WITH_VALUE);
    if (aliasSub.value === undefined) return { decision: ASK, reason: `alias git ${sub} sin subcomando reconocible` };
    return classifyGitSubcommand(aliasSub.value, [...aliasTokens.slice(aliasSub.index + 1), ...args], depth + 1);
  }
  return null;
}

function classifyGit(tokens, i) {
  const sub = firstNonOption(tokens, i + 1, GIT_OPTS_WITH_VALUE);
  const bypass = tokens.slice(i + 1, sub.index).find((t) => POLICY_BYPASS_OPTS.test(t));
  if (bypass) return { decision: DENY, reason: `git ${bypass} permite saltarse la política de git` };

  // `git` o `git --version` como primer comando es inofensivo; como argumento de otro
  // comando (xargs, Set-Alias, env…) no se sabe qué subcomando acabará ejecutando.
  if (sub.value === undefined) return i === 0 ? null : { decision: ASK, reason: "git invocado de forma indirecta" };
  return classifyGitSubcommand(sub.value, tokens.slice(sub.index + 1));
}

function classifySegment(segment) {
  const tokens = tokenize(segment);

  if (tokens.some((t) => VARIABLE_OR_ALIAS_TO_GIT.test(unescape(t)))) {
    return { decision: ASK, reason: "asignar git o gh a una variable o alias" };
  }

  const touchesGitDir = tokens.some((t) => GIT_DIR.test(t));
  const redirectsToFile = segment.replace(FD_DUPLICATION, "").replace(NULL_DEVICE, "").includes(">");
  const writesFiles = redirectsToFile || tokens.some((t) => FILE_WRITING_COMMANDS.has(baseName(t)));
  if (touchesGitDir && writesFiles) return { decision: DENY, reason: "escritura directa en .git/ desde la terminal" };

  for (let i = 0; i < tokens.length; i++) {
    if (invokes(tokens[i], "gh")) {
      const isBare = i === 0 && firstNonOption(tokens, 1).value === undefined; // `gh --version`
      if (!isBare) return { decision: DENY, reason: "gh interactúa con GitHub (repositorio remoto)" };
    }
    if (invokes(tokens[i], "git")) {
      const result = classifyGit(tokens, i);
      if (result) return result;
    }
  }
  return null;
}

/** Subcomandos de git que aparecen dentro de código en línea o de cadenas. */
function classifyEmbedded(command) {
  const results = [];
  for (const pattern of EMBEDDED_GIT) {
    for (const match of command.matchAll(pattern)) {
      const result = classifyGitSubcommand(match[1].toLowerCase(), []);
      if (result) results.push(result);
    }
  }
  return results;
}

/** El resultado más restrictivo entre todos los trozos del comando. */
function classifyCommand(command) {
  const results = splitSegments(command).map(classifySegment);
  results.push(...classifyEmbedded(command));
  if (CONFIG_ENV_VARS.test(command)) results.push({ decision: ASK, reason: "configuración de git por variables de entorno" });

  return results.find((r) => r?.decision === DENY) ?? results.find((r) => r?.decision === ASK) ?? null;
}

function deny(reason) {
  process.stderr.write(
    `Bloqueado por la política de git (AGENTS.md §6): ${reason}. ` +
      "El usuario se encarga de todo lo que toca el repositorio remoto: dale el comando exacto y explica qué hace.\n",
  );
  process.exit(2);
}

function ask(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: `Requiere tu consentimiento (AGENTS.md §6): ${reason}.`,
      },
    }),
  );
  process.exit(0);
}

async function main() {
  const input = await readStdinJson();
  if (!input) {
    // No se puede juzgar una entrada ilegible; se deja constancia y se permite.
    process.stderr.write("git-guard: entrada no válida, no se ha evaluado.\n");
    process.exit(0);
  }

  const { tool_name: tool, tool_input: args = {} } = input;

  if ((tool === "Bash" || tool === "PowerShell") && typeof args.command === "string") {
    const result = classifyCommand(args.command);
    if (result?.decision === DENY) deny(result.reason);
    if (result?.decision === ASK) ask(result.reason);
  }

  if (tool === "Edit" || tool === "Write" || tool === "NotebookEdit") {
    const filePath = editedPath(args);
    if (filePath && GIT_DIR.test(filePath)) deny(`edición directa de ${filePath}`);
  }

  process.exit(0);
}

main();
