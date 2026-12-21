# Skills

Procedimientos reutilizables que Claude carga cuando la tarea los necesita o cuando se invocan con `/<nombre>`.

> Estado: **pendiente de definir** (paso 3).

## Estructura

```
.claude/skills/
  <nombre-skill>/
    SKILL.md        instrucciones (obligatorio)
    ...             plantillas, ejemplos o scripts de apoyo (opcional)
```

## Formato de `SKILL.md`

```md
---
name: nombre-skill
description: Qué hace y cuándo usarla (de este texto depende que se active).
---

Pasos, reglas y criterios de verificación.
```

Las instrucciones se redactan según `AGENTS.md` §9 (convenciones de prompting de la guía oficial de Anthropic).
