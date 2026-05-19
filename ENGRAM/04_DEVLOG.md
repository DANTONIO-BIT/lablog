# 04 — DevLog de Sesiones
**Instrucción:** Actualizar al inicio y al final de cada sesión de desarrollo.

---

## Formato de entrada

```
## YYYY-MM-DD — [Resumen en una línea]

**Hecho:**
- Item 1
- Item 2

**Decisiones tomadas:**
- Decisión (→ ver 03_DECISIONS.md si es relevante)

**Bugs encontrados:**
- Bug description

**Próxima sesión:**
- Tarea prioritaria 1
- Tarea prioritaria 2

**Tiempo invertido:** Xh
```

---

## 2026-05-17 — LabText renderer + notebook styling (EntryView + StepCapture preview)

**Hecho:**

*`src/components/ui/LabText.tsx` (nuevo):*
- Renderizador de texto enriquecido para campos del cuaderno (sin dependencias externas — parser propio)
- Inline: `**[26/3]**` → chip con fondo `bg-primary/10 text-primary font-mono` (fecha/valor destacado)
- Inline: `**texto**` → `<strong>` semibold
- Líneas `- item` / `* item` → `<BulletList>` con punto coloreado (`bg-current opacity-50`)
- Líneas `1. item` → `<NumberedList>` con número bold
- `variant="timeline"` → `<Timeline>` con círculos numerados + línea conectora vertical (para Procedimiento)
- Agrupa líneas consecutivas del mismo tipo en un solo bloque
- Fix: evita `Array.at()` (ES2022) — usa `arr[arr.length - 1]` para compatibilidad con target ES2020

*`src/views/EntryView.tsx` (rediseño completo):*
- Header de entrada: título H1 grande, monospace entry num, badges norm/signed, autor+fecha+proyecto, botones PDF/print
- Metadata en grid 2 columnas con separadores
- Componente `<Section>` reutilizable: left-border coloreado + label coloreado + `bg` tintado
  - Paleta (consistente con StepCapture preview): objective=`#1D9E75`, procedure=`#534AB7`, observations=`#BA7517`, conclusions=`#1D9E75`, deviations=`#A32D2D`, references=`#3B6D11`
- Procedimiento usa `<LabText variant="timeline">` — pasos como timeline visual
- Tablas materiales/equipos con `hover:bg-primary/3`
- Condiciones ambientales en pill row compacto
- Firma con `bg-success-light/40`

*`src/views/NewEntry/StepCapture.tsx`:*
- Preview de secciones parseadas usa `<LabText>` en lugar de `whitespace-pre-wrap`
- Gradient fade-out (`bg-gradient-to-t`) para truncar contenido a max-h
- Label de sección hereda color del config (no siempre `text-tx3`)
- Procedimiento ya muestra mini-timeline en el preview

**Bugs corregidos:**
- `segs.at(-1)` → `segs[segs.length - 1]` (Array.at no existe en ES2020 target)

**Pendiente:**
- [ ] Test guided voice (TTS + auto-recording) en Chrome/Safari real
- [ ] TrOCR en prod build offline
- [ ] PWA manifest
- [ ] PDF imagen embebida
- [ ] Playwright E2E

**Tiempo invertido:** ~1.5h

---

## 2026-05-17 — Guided voice mode + three-tier OCR + advanced voice parser

**Hecho:**

*Three-tier OCR system:*
- `src/modules/ocr/ollama.ts` — Ollama local (llama3.2-vision, minicpm-v, llava…), 2.5s connectivity check, base64 no data-URL prefix
- `src/modules/ocr/vlm.ts` — OpenRouter VLMs (Gemini Flash, GPT-4o, Claude 3.5…), JSON structured output, conditionally omits `response_format` for Anthropic models
- `src/db/queries/settings.ts` — Added `getSetting<T>()` / `saveSetting()` generic helpers
- `src/types/index.ts` — Added `OCREngine` and `OCRPreference` types
- `src/views/Settings.tsx` — Full OCR settings section: tier preference, Ollama detect/model/CORS hint, OpenRouter key/model
- `src/views/NewEntry/StepCapture.tsx` — `settingsRef` cached on mount, `resolveTier()`, engine badge UI

*Voice recognition:*
- `src/modules/voice/useVoice.ts` — continuous SpeechRecognition hook, auto-restart on silence, Safari-safe
- `src/types/speech.d.ts` — Full Web Speech API TS declarations (not in TS DOM lib by default)
- `src/modules/ocr/useOCR.ts` — Added `parseVoice()` with ~60 natural-speech patterns per field, sentence-level detection, no lookbehind (Safari 15 compat)
- `src/modules/voice/parseVoiceAdvanced.ts` — Filler removal, date tagging, bullet formatting, materials extraction (INORGANIC_RE + MATERIAL_NOUN_RE with anti-preposition lookahead + verb patterns + LOT_RE)
- `src/i18n/index.ts` — Added ~15 new keys per lang (voice, OCR engine labels)

*Guided voice mode:*
- `src/views/NewEntry/GuidedVoice.tsx` (NEW) — 7-section sequential wizard, TTS via `window.speechSynthesis`, auto-start recording after prompt, materials row-by-row with "listo"/"done" command, skip detection, summary screen
- `StepCapture.tsx` — GUIDED button alongside VOZ, `guidedMode` state, `buildDisplayText()` helper, full UI replacement when guided mode active

**Decisiones tomadas:**
- Guided voice uses inline `lang === 'es' ? ... : ...` not `t()` (t() reads module-level var, unreliable in nested component)
- Materials section uses incremental `voice.transcript` diff — each newly finalized chunk processed independently
- TTS `onend` → auto-start recording (hands-free lab use case)
- `sectionIndexRef` / `phaseRef` to avoid stale closures in callbacks
- → Ver `03_DECISIONS.md`

**Bugs corregidos:**
- `VLM_MODELS as const` caused TS literal type error with `useState` — fixed with `useState<string>(DEFAULT_VLM_MODEL)`
- `MATERIAL_NOUN_RE` was capturing preposition phrases ("DNA para extracción") — fixed with negative lookahead via `new RegExp()` constructor
- SpeechRecognition not in TS DOM lib — fixed with `src/types/speech.d.ts`

**Pendiente:**
- [ ] Guided voice: test en Chrome/Safari con TTS real
- [ ] TrOCR en producción (build) con WebGPU
- [ ] PDF con imagen embebida
- [ ] PWA manifest + service worker
- [ ] OPFS cache para modelo TrOCR

**Tiempo invertido:** ~6h

---

## 2026-05-17 — v2 completa + OCR pipeline TrOCR (Web Worker)

**Hecho:**

*v2 React+Vite+TypeScript — app completa:*
- `src/App.tsx` — DB init gate, splash screen, route guards completos
- `src/main.tsx` — React DOM mount
- `src/views/Search.tsx` — búsqueda full-text con debounce 300ms
- `src/views/Settings.tsx` — perfil, export/import JSON, danger zone
- Todas las rutas wired: `/`, `/onboarding`, `/project/new`, `/project/:id`, `/entry/new`, `/entry/:id`, `/search`, `/settings`

*Fixes de build:*
- `StepCapture.tsx` — eliminado `require()` (CJS), reemplazado con ESM import
- `StepForm.tsx` — eliminado `nm` y `NORMS` import sin usar
- `StepSign.tsx` — eliminados `updateDraft`, `lang` sin usar
- `pdf/export.ts` — `doc.internal.getNumberOfPages()` → `doc.getNumberOfPages()`
- `db/queries/entries.ts` — double-cast `as unknown as EntryRow`
- `tsconfig.node.json` — añadido `skipLibCheck`, `types: ["node"]`, `@types/node` instalado

*OCR pipeline — múltiples iteraciones:*
- Problema raíz 1: `require is not defined` → `tesseract.js` src/index.js es CJS; fix: mover de `exclude` a `include` en optimizeDeps para que Vite lo pre-bundle (CJS→ESM)
- Problema raíz 2: COOP/COEP headers faltaban en dev server → añadidos a `vite.config.ts server.headers`
- Migración a TrOCR (`@xenova/transformers` → `@huggingface/transformers`):
  - `@xenova/transformers` v2: ONNX `registerBackend` error en Vite (webpack bundle interno vs ESM order)
  - `@huggingface/transformers` v4: misma arquitectura, mismo error
  - **Solución definitiva**: Web Worker con `type: 'module'` — ONNX inicializa limpio en worker scope (sin `window`/`document` globals)
- Bug 72% stuck: conflicto de IDs en `ask()` — payload pasaba `id: _msgId` que overrideaba el id interno después del `++_msgId`; fix: eliminar `id` del payload del caller
- `device: 'auto'` para usar WebGPU si disponible (vs `'wasm'` que es ~10x más lento)

**Stack decisiones clave:**
- TrOCR `Xenova/trocr-small-handwritten` — modelo específico para handwriting, ~200MB, se cachea en browser
- Arquitectura: main thread → postMessage → Worker → @hf/transformers → ONNX → HuggingFace CDN

**Archivos nuevos:**
- `src/workers/trocr.worker.ts` — worker ONNX aislado
- `src/modules/ocr/trocr.ts` — preprocessing + line detection + message passing
- `src/views/Search.tsx`, `Settings.tsx`

**Pendiente verificar:**
- [ ] TrOCR en producción (build) con WebGPU — la primera carga en dev puede ser lenta
- [ ] PWA manifest + service worker (siguiente fase)
- [ ] Galería multi-imagen por entrada
- [ ] Cache model offline en OPFS

**Tiempo invertido:** ~4h

---

## 2026-05-16 — Motor OCR rediseñado + fixes de syncForm

**Hecho:**
- `cleanOCR()` — normaliza el texto crudo: tabs, saltos, espacios múltiples
- `parseOCR()` — parser multi-patrón: detecta headers por `:`, MAYÚSCULAS, numerados (`1.`, `2)`), markdown (`#`)
- `_matchField()` — mapea header a campo destino con ~40 keywords ES+EN por sección
- `renderParsedPrev()` — preview visual con color-coded sections antes de distribuir
- `reparseOCR()` — re-análisis on-demand si el usuario edita el texto crudo
- `applyOCR()` — aplica el parsed result al entry; reemplaza el `distrib()` original
- `startVoice()` — hook arquitectural para audio futuro (toast "próximamente")
- `syncForm()` — ahora sincroniza TODOS los campos: title, objective, procedure, observations, **deviations, conclusions, references, batch** (bug crítico corregido)
- Textareas en stepForm() ahora tienen ids (`fdev`, `fconc`, `frefs`) y usan `oninput` en lugar de `onchange`
- `goNewEntry()` — resetea `parsedOCR` al iniciar nueva entrada
- Botón de voz (🎙 VOZ pronto) visible en Step 0, no funcional todavía, muestra toast
- Sintaxis JS verificada: ✓ sin errores

**Bugs corregidos:**
- ✅ syncForm() incompleto → pérdida de contenido en deviations/conclusions/refs al addMat/addEq
- ✅ onchange → oninput en textareas (captura sin requerir blur)

**Pendientes para próxima sesión:**
- [ ] Imagen embebida en PDF (doExportPDF no la incluye todavía)
- [ ] PWA manifest + service worker
- [ ] Galería de imágenes (actualmente solo 1 por entrada)
- [ ] Cache Tesseract lang data en IndexedDB (offline sin CDN)

**Tiempo invertido:** 1.5h

---

## 2026-05-16 — Setup inicial del proyecto

**Hecho:**
- Análisis completo del MVP `lablog.html` (950 líneas, Vanilla JS)
- Identificación de 6 bugs críticos en el MVP
- Creación de toda la arquitectura base de desarrollo:
  - `CLAUDE.md` con reglas del proyecto
  - `ENGRAM/` sistema de memoria completo (00-04)
  - `docs/SDD.md` (Kayao SDD)
  - `.opencode/config.json` con configuración de agentes
- Definición del roadmap completo v1.0 → v3.0

**Bugs identificados en MVP:**
- `syncForm()` incompleto → pérdida de contenido en textareas al añadir material/equipo
- Imagen no aparece en PDF exportado
- Número de entrada puede colisionar en import cross-device
- "Continuar de todos modos" en checklist ignora estado real
- Tesseract desde CDN → no funciona offline
- Sin PWA manifest → no instalable

**Decisiones tomadas:**
- Mantener MVP v1.0 intacto como rama estable
- v1.1 = fixes + PWA sobre vanilla JS (no migrar stack todavía)
- v1.2 = migración a Vite + React + TypeScript
- Hash SHA-256 excluye imágenes (base64 muy pesado)
- → Ver `03_DECISIONS.md` para razonamiento completo

**Próxima sesión:**
1. Fix bugs críticos en `lablog.html` v1.1 (syncForm, imagen en PDF)
2. Añadir PWA manifest básico al HTML
3. Cachear Tesseract lang data en IndexedDB (primera carga con internet, después offline)
4. Mejorar distribución OCR con más keywords en español

**Tiempo invertido:** 1h (setup arquitectura)

---

*[Las sesiones más recientes van arriba]*
