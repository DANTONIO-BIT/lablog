# AGENTS.md — LabLog

> Instrucciones para agentes AI (Claude Code, GitHub Copilot, OpenCode, Cursor, etc.)
> Lee este archivo completo antes de modificar cualquier código.

---

## Contexto del proyecto

LabLog es un ELN (Electronic Lab Notebook) 100% client-side. Toda la lógica ocurre en el navegador del usuario — no hay servidor, no hay API propia, no hay autenticación remota.

**Constraints irrenunciables:**
1. **Sin backend nunca** — ni fetch a endpoints propios, ni auth servers
2. **Output = un único archivo HTML** — `vite-plugin-singlefile` genera `dist/index.html` autónomo
3. **Entradas firmadas son inmutables** — nunca modificar campos de una entry con `signed: true`
4. **Bilingüe obligatorio** — todo string visible al usuario debe tener clave en `TR.es` y `TR.en` en `src/i18n/index.ts`
5. **SHA-256** se calcula sobre el entry completo sin imágenes (base64 excluido)

---

## Stack exacto

```
Vite 5 + React 18 + TypeScript strict
PGlite (@electric-sql/pglite) — PostgreSQL WASM en IndexedDB
Zustand — estado global (src/store/app.store.ts)
Tailwind CSS 3 — estilos
GSAP 3 — animaciones (NUNCA animar state React — solo refs)
Tesseract.js — OCR client-side
jsPDF — export PDF
vite-plugin-singlefile — output bundleado
Web Speech API — dictado de voz
```

---

## Reglas de código

- Arrow functions siempre
- Comentarios de código en inglés
- Sin comentarios obvios — solo el WHY no-obvio
- No animar state de React — siempre refs + GSAP
- TypeScript strict — sin `any` sin justificación
- No añadir dependencias sin evaluar impacto en bundle size

---

## Arquitectura crítica

### Base de datos (PGlite)

```typescript
// src/db/client.ts — migraciones idempotentes con CREATE TABLE IF NOT EXISTS
// src/db/queries/projects.ts — CRUD proyectos
// src/db/queries/entries.ts  — CRUD entradas + importAll/exportAll
```

El campo `norms` es JSONB array: `["GLP","GMP"]`. El campo `norm` TEXT es legacy (backward compat).

### Normativas

```typescript
// src/norms/index.ts
// NORMS: Record<'GLP'|'GMP'|'ISO', NormConfig>
// getUnifiedChecklist(norms: Norm[]): UnifiedCheckItem[]
//   → fusiona checklists, deduplica por id, etiqueta con norms[]
```

### OCR — tres tiers

1. **Ollama local** (`src/modules/ocr/ollama.ts`) — requiere `OLLAMA_ORIGINS="*" ollama serve`
2. **OpenRouter cloud** (`src/modules/ocr/openrouter.ts`) — requiere API key
3. **TrOCR / Tesseract** (`src/workers/trocr.worker.ts`) — offline, en Web Worker

**CRÍTICO — TrOCR**: `@huggingface/transformers` DEBE correr en Web Worker. Nunca importar en hilo principal.
**CRÍTICO — Tesseract.js**: va en `optimizeDeps.include`, NO en `exclude`.
**CRÍTICO — vite.config.ts**: el dev server requiere headers COOP/COEP para SharedArrayBuffer.

### Voz

```typescript
// src/modules/voice/useVoice.ts        — Web Speech API hook
// src/modules/voice/parseVoiceAdvanced.ts — parser de transcript (ES+EN)
// src/views/NewEntry/GuidedVoice.tsx   — UI sección-por-sección con auto-avance
```

El dictado guiado auto-avanza por silencio (2.6s). Comandos de voz: "siguiente", "omitir", "atrás", "repetir".

### Rendering de texto

```typescript
// src/components/ui/LabText.tsx
// Formato: **[fecha]** → chip, **bold**, - item → bullets, 1. → timeline
// SIEMPRE usar <LabText> para campos de entrada — nunca whitespace-pre-wrap crudo
```

Paleta fija de secciones en EntryView:
- `objective` → `#1D9E75`
- `procedure` → `#534AB7`
- `observations` → `#BA7517`
- `conclusions` → `#1D9E75`
- `deviations` → `#A32D2D`

---

## Flujo de nueva entrada (wizard)

```
StepCapture (voz/texto/imagen)
  ↓ setOCR(text, parsed, imageDataUrl)
StepForm (formulario estructurado)
  ↓ updateDraft(fields)
StepChecklist (checklist unificado de normativas)
  ↓ checklist completo
StepSign (firma SHA-256 → entry inmutable)
```

---

## Roles de agente

### Implementador (default)
Modificar código siguiendo las reglas anteriores. Verificar build limpio con `npm run build` antes de reportar done.

### Arquitecto
Evaluar decisiones técnicas contra los 5 constraints irrenunciables. Registrar decisiones en `ENGRAM/03_DECISIONS.md`.

### QA / Tester
Flujos críticos a verificar manualmente:
1. Crear proyecto con normas combinadas → nueva entrada → dictado guiado → formulario → checklist → firma → export PDF
2. Compliance: checklist debe bloquear firma si hay ítems sin marcar
3. Integridad: export JSON → import → hashes SHA-256 idénticos
4. Bilingüe: todas las keys de `TR` en ES y EN

### Devlog
Al finalizar una sesión, actualizar `ENGRAM/04_DEVLOG.md` con cambios, decisiones y próximos pasos.

---

## Comandos útiles

```bash
npm run dev      # servidor de desarrollo → localhost:5173
npm run build    # build → dist/index.html (standalone)
npm run lint     # ESLint
```

---

## Qué NO hacer

- No hacer fetch a URLs externas durante uso normal (solo OCR cloud es opt-in)
- No modificar entradas con `signed: true`
- No añadir strings sin traducir al inglés también
- No mover lógica pesada (ONNX, Tesseract) fuera del Web Worker
- No commitear `.env`, archivos `.traineddata`, `dist/`, `node_modules/`
