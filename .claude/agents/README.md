# Agentes

Subagentes del proyecto. Cada agente es un archivo `<nombre>.md` en esta carpeta.

## Agentes actuales

| Agente | Modelo · esfuerzo | Herramientas | Cuándo |
|---|---|---|---|
| `qa-reviewer` | `sonnet` · `medium` | Read, Grep, Glob, Bash (limitado por `qa-bash-guard`) | Siempre, tras cualquier trabajo que modifique archivos. Lo garantiza `review-gate`. |

Por ahora no hay jerarquía de especialistas (ver `AGENTS.md` §8).

## Formato

Como en `qa-reviewer.md`, cada campo lleva un comentario que explica por qué tiene ese valor.

```md
---
name: nombre-en-kebab-case
description: Cuándo debe usarse este agente (el agente principal decide a partir de este texto).
tools: Read, Grep, Glob          # opcional: si se omite, hereda todas
model: sonnet                    # sonnet | opus | haiku | inherit
effort: medium                   # low | medium | high | xhigh | max
maxTurns: 25                     # tope de pasos
color: orange
hooks:                           # opcional: hooks que solo corren mientras trabaja este agente
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: node "$CLAUDE_PROJECT_DIR/.claude/hooks/<script>.mjs"
---

Prompt de sistema del agente: rol, alcance, reglas y formato de entrega.
```

## Reglas comunes

- Todos los agentes siguen `AGENTS.md` (convenciones, código limpio, ODD y política de git: commits con consentimiento, nunca el remoto).
- Los prompts se escriben según `AGENTS.md` §9: tono normal con el porqué, comportamientos concretos, sin «piensa detenidamente» y con esfuerzo `medium` por defecto.
- Cada agente recibe un outcome concreto y devuelve evidencias de verificación.
- Se conceden solo las herramientas que necesita el rol (mínimo privilegio).
- Los agentes nuevos solo están disponibles en una sesión nueva de Claude Code.
