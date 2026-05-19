# 03 — Log de Decisiones
**Formato:** FECHA | DECISIÓN | ALTERNATIVAS DESCARTADAS | RAZÓN

---

## 2026-05-17 | Sistema OCR de 3 tiers: Ollama > OpenRouter > TrOCR

**Decisión:** Implementar un sistema de tiers con fallback automático:
1. Ollama local (`http://localhost:11434`) — datos nunca salen del dispositivo
2. OpenRouter cloud — calidad máxima, requiere API key
3. TrOCR offline (Web Worker) — siempre disponible, menor calidad en handwriting

**Lógica de selección:**
- Preferencia configurable en Settings: auto | ollama | cloud | trocr
- Auto: Ollama (si detectado) → OpenRouter (si tiene key) → TrOCR
- Cloud falla → fallback automático a TrOCR con toast informativo
- Ollama preferido pero no disponible → baja al siguiente tier

**Por qué Ollama y no Python directo:**
Ollama es un ejecutable nativo (no requiere Python), instala en Mac/Win/Linux con un click, UI de menubar. El único friction es `OLLAMA_ORIGINS="*"` para CORS, que documentamos con un botón de copiar en Settings.

**Modelos de visión soportados (prioridad):**
`llama3.2-vision > minicpm-v > llava-phi3 > llava > bakllava > deepseek-vl > qwen2-vl > moondream`

**VLM models (OpenRouter, default: gemini-flash-1.5):**
`gemini-flash-1.5 | gemini-pro-1.5 | gpt-4o-mini | gpt-4o | claude-3.5-haiku | claude-3.5-sonnet`

**Formato de imagen:**
- Ollama API: base64 puro (sin `data:image/...;base64,` prefix)
- OpenRouter API: data URL completa en `image_url.url`

**Claude via OpenRouter:** No soporta `response_format: { type: "json_object" }`. El flag se omite condicionalmente para modelos que contengan "anthropic" o "claude" en el ID.

**Archivos clave:**
- `src/modules/ocr/ollama.ts` — Ollama integration + model detection
- `src/modules/ocr/vlm.ts` — OpenRouter integration + VLM_MODELS list
- `src/db/queries/settings.ts` — getSetting/saveSetting genéricos
- Settings keys: `ocr_preference`, `openrouter_api_key`, `openrouter_model`, `ollama_model`

---

## 2026-05-17 | Web Worker `type: module` para aislar ONNX Runtime Web

**Decisión:** TrOCR (`@huggingface/transformers`) corre exclusivamente en un Web Worker con `{ type: 'module' }`. El hilo principal solo hace postMessage.

**Alternativas descartadas:**
- Import directo en hilo principal — `registerBackend` undefined en onnxruntime-web. El bundle webpack interno de ONNX depende de que `window`/`document` no existan al inicializar; Vite's ESM serving rompe ese orden.
- `@xenova/transformers` v2 — misma arquitectura interna, mismo error.
- `device: 'wasm'` explícito — WASM es ~10x más lento que WebGPU cuando está disponible.

**Razón:** El scope de un worker no tiene `window`/`document`. ONNX inicializa limpio, `registerBackend` funciona. Es además la aproximación oficial recomendada por transformers.js docs.

**Detalles de implementación:**
```typescript
// main thread
new Worker(new URL('../../workers/trocr.worker.ts', import.meta.url), { type: 'module' })

// worker — ONNX corre aquí
import { pipeline, env } from '@huggingface/transformers';
pipe = await pipeline('image-to-text', 'Xenova/trocr-small-handwritten', { device: 'auto' });
```

---

## 2026-05-17 | Protocolo ID en ask() — payload nunca debe contener `id`

**Decisión:** La función `ask()` en `trocr.ts` asigna internamente el ID (`const id = ++_msgId`). El caller nunca pasa `id` en el payload. El worker hace echo de `id` en la respuesta.

**Bug que originó esta decisión:**
El caller pasaba `{ url, id: _msgId }` — pero `_msgId` se capturaba ANTES del `++` dentro de `ask()`. El spread `{ type, id: newId, ...payload }` hacía que `payload.id` (valor viejo) sobreescribiera `id` (valor nuevo). El worker respondía con el ID viejo, el handler esperaba el nuevo → promise nunca resolvía, stuck al 72%.

**Fix:**
```typescript
// Antes (roto):
const res = await ask<...>('recognize', { url, id: _msgId }); // id conflicts!
// Después (correcto):
const res = await ask<...>('recognize', { url }); // ask() gestiona id internamente
```

---

## 2026-05-17 | COOP/COEP headers en dev server (no solo producción)

**Decisión:** Añadir `Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: credentialless` al `server.headers` en `vite.config.ts`.

**Alternativas descartadas:**
- Solo en `vercel.json` para producción — SharedArrayBuffer (requerido por Tesseract.js v5 WASM y ONNX multithreading) no funciona en dev sin estos headers.

**Razón:** Tesseract.js v5 y onnxruntime-web requieren SharedArrayBuffer para threading. SharedArrayBuffer solo está disponible en contextos "cross-origin isolated". `credentialless` (en vez de `require-corp`) permite cargar el modelo de HuggingFace CDN sin CORS headers.

---

## 2026-05-17 | tesseract.js en optimizeDeps.include (no exclude)

**Decisión:** `tesseract.js` va en `optimizeDeps.include`, no en `exclude`.

**Razón:** `tesseract.js` tiene `"main": "src/index.js"` — es CommonJS puro. Excluirlo significa que Vite sirve el CJS raw al browser → `require is not defined`. Incluirlo hace que esbuild lo pre-bundle como ESM antes de servir. `@electric-sql/pglite`, `@huggingface/transformers` y `onnxruntime-web` van en `exclude` porque manejan su propio WASM y no se deben reescribir.

---

## 2026-05-17 | TrOCR sobre Tesseract para reconocimiento de escritura manual

**Decisión:** Usar `Xenova/trocr-small-handwritten` (Microsoft TrOCR via @huggingface/transformers) para OCR de cuadernos de laboratorio manuscritos.

**Alternativas descartadas:**
- Tesseract.js con perfil manuscrito — entrenado para texto impreso, precision <20% en handwriting real de laboratorio.
- TrOCR large — ~1.2GB, demasiado grande para primera carga web.
- Google Vision API / AWS Textract — requieren backend/red, rompen el offline.

**Razón:** TrOCR small (~200MB, cacheable en browser) está específicamente entrenado en texto manuscrito en inglés/europeo. Se cachea en browser tras la primera descarga. Pipeline: image → canvas preprocessing → horizontal projection line detection → TrOCR por línea → join → parseOCR().

---

## 2026-05-16 | vite-plugin-singlefile como build target

**Decisión:** Usar `vite-plugin-singlefile` para producir un único `index.html` en el build.

**Alternativas descartadas:**
- Vite default (múltiples archivos) — rompe el diferenciador de "un solo archivo"
- Webpack bundle → script tag en HTML — más complejo, menos mantenible
- Quedarse en vanilla JS — escala mal, sin tipos, sin testing

**Razón:** El diferenciador de LabLog es ser distribuible como un solo archivo. Con `vite-plugin-singlefile` se mantiene la DX de React+TS y el UX de "descarga y abre".

---

## 2026-05-16 | Tesseract lazy-loaded, language data en IndexedDB

**Decisión:** En v1.1, cachear los language data de Tesseract en IndexedDB tras la primera carga.

**Alternativas descartadas:**
- Bundlear Tesseract WASM + language data en el HTML — el archivo sería >10MB
- Mantener CDN indefinidamente — requiere internet siempre, rompe el offline

**Razón:** La primera carga puede requerir internet, pero tras eso la app funciona completamente offline. Es el compromiso correcto entre tamaño del archivo y funcionalidad offline.

---

## 2026-05-16 | SHA-256 via Web Crypto API (nativa), sin librería

**Decisión:** Usar `crypto.subtle.digest('SHA-256', ...)` del browser nativo.

**Alternativas descartadas:**
- `sha256` npm package — añade peso innecesario cuando el browser lo provee
- Hash simple (MD5, CRC) — no tiene valor en contexto regulatorio

**Razón:** Web Crypto es estándar W3C, disponible en todos los browsers target, produce un hash cryptográficamente seguro sin dependencias externas.

---

## 2026-05-16 | Imágenes excluidas del hash SHA-256

**Decisión:** El hash se calcula sobre el entry completo CON `images: []` (array vacío).

**Alternativas descartadas:**
- Incluir imágenes en base64 en el hash — el payload sería de varios MB, el hash tardaría segundos
- Hash separado por imagen — más complejo de verificar

**Razón:** El hash debe verificarse rápidamente. Las imágenes están vinculadas lógicamente a la entrada pero el texto es lo regulatoriamente relevante. Las imágenes se muestran en el PDF de todas formas.

---

## 2026-05-16 | Zustand en lugar de Context o Redux

**Decisión:** Usar Zustand para state management en v2.

**Alternativas descartadas:**
- React Context — performance problems con re-renders frecuentes (OCR progress updates)
- Redux Toolkit — boilerplate excesivo para el tamaño del estado
- Jotai/Recoil — menos maduro, menor ecosistema

**Razón:** El estado de la app es simple (user + activeProject + entryDraft + step). Zustand es 2KB, sin boilerplate, y tiene buen soporte para IndexedDB via middleware.

---

## 2026-05-16 | Roadmap: No migrar a React hasta v1.2

**Decisión:** La v1.1 se hace sobre el archivo `lablog.html` vanilla, sin migrar stack.

**Razón:** La migración a React+Vite es costosa. Hay bugs que afectan usuarios reales. Prioridad: corregir bugs y añadir PWA sobre el código existente. La migración viene después, cuando la base funcional esté estabilizada.

---

## 2026-05-16 | Entry number format: "PP-YYYY-NNNN"

**Decisión:** El número de entrada usa el patrón `{projectId padded 2}-{year}-{sequence padded 4}`.
Ejemplo: `01-2026-0001`.

**Issue identificado:** En v1.0, el sequence se basa en count de entradas del proyecto, lo que puede colisionar al importar backups de otro dispositivo.

**Fix planeado para v1.1:** Añadir prefix random de 4 chars (UUID slice) al inicializar el proyecto, incorporarlo al número de entrada. Ejemplo: `A3F1-01-2026-0001`.

---

*[Añadir nuevas decisiones al inicio de esta lista con fecha YYYY-MM-DD]*
