# Hooks

Scripts que Claude Code ejecuta automáticamente en momentos concretos (antes o después de usar una herramienta, al terminar, etc.). Garantizan reglas que no dependen de que el modelo «se acuerde».

- Los scripts viven en esta carpeta. Lo que comparten varios está en `lib/` (`lib/shell.mjs`: análisis de comandos).
- Se **registran** en `.claude/settings.json`, para toda la sesión y sus subagentes, o en el frontmatter de un agente, solo mientras ese agente trabaja. Sin registro no se ejecutan.
- Un hook `PreToolUse` que termina con `exit 2` bloquea la acción, y su `stderr` llega a Claude como motivo.

## Índice

| Hook | Dónde se registra | Evento · matcher | Qué hace |
|---|---|---|---|
| `git-guard.mjs` | `settings.json` | `PreToolUse` · `Bash\|PowerShell` | Política de git de AGENTS.md §6. **Permite** el trabajo local. **Pide consentimiento** (`permissionDecision: "ask"`) para lo que crea o reescribe commits, para git invocado de forma indirecta (`xargs git`, variables) y para los alias de shell (`!cmd`). **Bloquea** el remoto (`push`, `pull`, `fetch`, `clone`, `ls-remote`, `remote add/show…`, `submodule update`), todo `gh`, `-c`/`--config-env`/`--exec-path` (permiten saltarse la política) y las escrituras en `.git/` desde la terminal. Traduce los alias de git del usuario antes de decidir. |
| `git-guard.mjs` | `settings.json` | `PreToolUse` · `Edit\|Write\|NotebookEdit` | Bloquea editar archivos dentro de `.git/` (sin distinguir mayúsculas). |
| `review-gate.mjs mark-dirty` | `settings.json` | `PostToolUse` · `Edit\|Write\|NotebookEdit` | Anota cada archivo del proyecto modificado como pendiente de revisión (en `.claude/state/`, ignorado por git). |
| `review-gate.mjs check` | `settings.json` | `Stop` | Si hay pendientes, impide cerrar el turno y pide lanzar `qa-reviewer`. Como máximo 2 bloqueos seguidos; después deja cerrar, avisa al usuario y descarta los pendientes. |
| `review-gate.mjs mark-reviewed` | frontmatter de `qa-reviewer` | `Stop` | Limpia los pendientes al terminar la revisión. |
| `qa-bash-guard.mjs` | frontmatter de `qa-reviewer` | `PreToolUse` · `Bash\|PowerShell` | La terminal del revisor solo admite comandos de lectura (`git status/diff/log/show/blame`, `tail`, `head`, `wc`, `ls`, `cat`, `grep`, `echo`, `pwd`) y `npm run typecheck/build`, sin redirecciones a archivo. |

Los demás hooks se definirán en el paso 4.

## Límites conocidos

**`git-guard`**
- Analiza **todas** las palabras del comando, así que también actúa ante textos inofensivos como `echo "git push"`. Es preferible un falso positivo a dejar pasar una operación con el remoto.
- De las variables de entorno antepuestas solo se analizan las `GIT_CONFIG_*`. Las demás (`GIT_PAGER=… git log`) no.
- Es una red de seguridad, no un sandbox.
  - **Lo que sí detecta:**
    - git dentro de código en línea (`node -e "execSync('git commit')"`, `execFileSync('git', ['push'])`).
    - Alias creados en el mismo comando (`git config alias.…`), que piden consentimiento.
    - Configuración por variables `GIT_CONFIG_*`.
  - **Lo que no detecta:**
    - git ejecutado desde archivos: scripts de `package.json`, Makefile o un `.mjs`.
    - Alias escritos directamente en `~/.gitconfig` con Write, antes de usarlos.
  - La regla de fondo está en `AGENTS.md` §6.
- **Falsos positivos aceptados:**
  - `-c` siempre se bloquea, aunque la clave sea inofensiva (`-c core.quotepath=off`).
  - Una frase como «git push» dentro de un `echo` o un `grep` también actúa.
- **No se protege a sí mismo:** con `Edit` o `Write` se podrían modificar los hooks o `settings.json`. *Pendiente de decidir con el usuario.*
- **Sin probar:** cómo se comporta el aviso «ask» en cada modo de permisos (auto, `bypassPermissions`, subagentes en segundo plano).
- Si la entrada del evento no es JSON válido, deja pasar y lo anota en `stderr`.

**`review-gate`**
- Solo detecta cambios hechos con `Edit`, `Write` o `NotebookEdit`. Los cambios desde la terminal (p. ej. `npm install`, que modifica `package-lock.json`) no se marcan.
- `mark-reviewed` limpia los pendientes cada vez que termina `qa-reviewer`, aunque la revisión se haya cortado por `maxTurns`. El informe que llega al usuario muestra si fue completa.
- Los hooks del frontmatter de un agente solo se ejecutan si la carpeta del proyecto es de confianza (*trusted*). Sin ella, `review-gate` bloquea dos veces y después avisa.

## Probar los hooks a mano

Los casos de prueba se escriben en un archivo `.mjs` aparte, no en la línea de comandos: git-guard bloquearía el propio comando de prueba por contener texto como `git push`.

```bash
node ruta/a/casos.mjs .claude/hooks/git-guard.mjs
```
