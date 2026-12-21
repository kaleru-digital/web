// Utilidades compartidas por los hooks que analizan comandos de Bash o PowerShell.
// No es un parser de shell completo: es deliberadamente conservador. Ante la duda,
// los hooks prefieren un falso positivo (bloquear de más) a dejar pasar algo.

import path from "node:path";

const SEGMENT_SEPARATORS = /&&|\|\||[;|&\n]/;
// `2>&1` y similares duplican descriptores, no separan comandos ni escriben archivos.
export const FD_DUPLICATION = /\d?>&\d/g;
const QUOTES_AND_ESCAPES = /["'`\\]/g;

export function readStdinJson() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) return resolve(null);
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve(null);
      }
    });
  });
}

/** Trozos de un comando separados por &&, ||, ;, |, & o salto de línea. */
export function splitSegments(command) {
  return command.replace(FD_DUPLICATION, " ").split(SEGMENT_SEPARATORS);
}

/** Palabras de un trozo, sin paréntesis, comillas ni `$` en los extremos. */
export function tokenize(segment) {
  return segment
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^[("'`$]+|[)"'`]+$/g, ""))
    .filter(Boolean);
}

/** Quita comillas y escapes interiores: `g\it` y `g"i"t` pasan a ser `git`. */
export function unescape(token) {
  return token.replace(QUOTES_AND_ESCAPES, "");
}

/** Nombre del ejecutable sin ruta ni `.exe`: `C:\...\git.exe` pasa a ser `git`. */
export function baseName(token) {
  return path.basename(token.replace(/\\/g, "/")).toLowerCase().replace(/\.exe$/, "");
}

/** ¿El token invoca el comando `name`, ya sea por ruta o escrito con escapes? */
export function invokes(token, name) {
  return baseName(token) === name || unescape(token).toLowerCase().replace(/\.exe$/, "") === name;
}

/** Primer argumento que no es una opción, a partir de `start`. */
export function firstNonOption(tokens, start, optionsWithValue = new Set()) {
  for (let i = start; i < tokens.length; i++) {
    const t = tokens[i];
    if (optionsWithValue.has(t)) {
      i++;
      continue;
    }
    if (!t.startsWith("-")) return { value: t, index: i };
  }
  return { value: undefined, index: tokens.length };
}

/** El argumento de ruta de un evento Edit, Write o NotebookEdit. */
export function editedPath(toolInput = {}) {
  const p = toolInput.file_path ?? toolInput.notebook_path;
  return typeof p === "string" ? p : null;
}
