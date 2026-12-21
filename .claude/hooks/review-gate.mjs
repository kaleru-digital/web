#!/usr/bin/env node
// Garantiza que qa-reviewer revise todo trabajo que modifique archivos (AGENTS.md §9).
//
//   mark-dirty     PostToolUse Edit|Write|NotebookEdit: anota el archivo como pendiente.
//   mark-reviewed  Stop de qa-reviewer (frontmatter): limpia los pendientes.
//   check          Stop de la sesión principal: si hay pendientes, impide cerrar el turno.
//
// Para no entrar en bucle, como mucho bloquea MAX_BLOCKS veces seguidas; después deja
// cerrar, avisa al usuario y descarta los pendientes para no volver a bloquear en
// turnos posteriores que no editen nada.

import fs from "node:fs";
import path from "node:path";
import { editedPath, readStdinJson } from "./lib/shell.mjs";

const MAX_BLOCKS = 2;
const UNREADABLE_STATE = "(estado de revisión ilegible)";

const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const stateFile = path.join(projectDir, ".claude", "state", "review-gate.json");
const emptyState = { pending: [], blocks: 0, lastReview: null };

function loadState() {
  if (!fs.existsSync(stateFile)) return { ...emptyState };
  try {
    return { ...emptyState, ...JSON.parse(fs.readFileSync(stateFile, "utf8")) };
  } catch {
    // Ante la duda, se exige revisión en lugar de dar por bueno un estado vacío.
    return { ...emptyState, pending: [UNREADABLE_STATE] };
  }
}

/** Escritura atómica (tmp + rename) para que ediciones en paralelo no dejen JSON a medias. */
function saveState(state) {
  try {
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, stateFile);
  } catch (error) {
    process.stderr.write(`review-gate: no se pudo guardar el estado: ${error.message}\n`);
  }
}

/** Ruta relativa al proyecto, o null si el archivo está fuera (memoria, planes, scratchpad). */
function projectRelative(filePath) {
  const relative = path.relative(projectDir, path.resolve(filePath));
  const outside = relative.startsWith("..") || path.isAbsolute(relative);
  return outside ? null : relative.replace(/\\/g, "/");
}

function markDirty(input) {
  const filePath = editedPath(input?.tool_input);
  if (!filePath) return;
  const relative = projectRelative(filePath);
  if (!relative || relative.startsWith(".claude/state/")) return;

  const state = loadState();
  if (!state.pending.includes(relative)) state.pending.push(relative);
  saveState(state);
}

function markReviewed() {
  saveState({ ...emptyState, lastReview: new Date().toISOString() });
}

function check() {
  const state = loadState();
  if (state.pending.length === 0) return;
  const files = state.pending.join(", ");

  if (state.blocks >= MAX_BLOCKS) {
    saveState({ ...emptyState, lastReview: state.lastReview });
    output({
      systemMessage: `⚠️ Revisión QA no realizada: estos cambios quedan sin revisar (${files}). Pide al agente que lance qa-reviewer.`,
    });
    return;
  }

  saveState({ ...state, blocks: state.blocks + 1 });
  output({
    decision: "block",
    reason:
      `Hay cambios sin revisar: ${files}. ` +
      "Antes de terminar, lanza el subagente qa-reviewer con el objetivo del trabajo y la lista de archivos cambiados " +
      "(sin tu razonamiento), y muestra al usuario su informe completo tal cual.",
  });
}

function output(payload) {
  process.stdout.write(JSON.stringify(payload));
}

const handlers = { "mark-dirty": markDirty, "mark-reviewed": markReviewed, check };

async function main() {
  const handler = handlers[process.argv[2]];
  if (!handler) {
    process.stderr.write(`review-gate: modo desconocido "${process.argv[2]}"\n`);
    process.exit(1);
  }
  handler(await readStdinJson());
}

main();
