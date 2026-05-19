# 02 — Roadmap de Fases
**Última revisión:** 2026-05-17

---

## Visión de releases

```
v1.0 ████████████████████ DONE   → lablog.html MVP (single file)
v1.1 ░░░░░░░░░░░░░░░░░░░░ PARKED → PWA + Polish sobre vanilla (pendiente)
v2   ████████████████░░░░ ACTIVO → React+Vite+TS app (src/) — base completa
v2.1 ░░░░░░░░░░░░░░░░░░░░ NEXT   → PWA + OCR prod verified + OPFS cache
v3.0 ░░░░░░░░░░░░░░░░░░░░ Q1 27  → Multi-device P2P sync
v3.1 ░░░░░░░░░░░░░░░░░░░░ Q2 27  → Team features (plantillas, historial)
v4.0 ░░░░░░░░░░░░░░░░░░░░ 2028   → Cloud opcional E2E encrypted
```

> **Nota (2026-05-17):** La migración React (que era v1.2) se aceleró y se hizo directamente como el `src/` principal. Los planes de v2.0+ del archivo original se han renumerado. Ver sesión 2026-05-17 en `04_DEVLOG.md`.

---

## v1.0 — MVP ✅ COMPLETADO (2026-05-15)

**Archivo:** `lablog.html`
**Stack:** Vanilla JS + Dexie + Tesseract + jsPDF (CDN)

### Features entregadas
- [x] Onboarding con perfil de usuario
- [x] Gestión de proyectos (crear, ver)
- [x] Flujo de 4 pasos: Captura → Formulario → Checklist → Firma
- [x] OCR on-device con Tesseract.js (ES/EN)
- [x] Distribución automática de texto OCR en campos
- [x] Formularios diferenciados por normativa (GLP / GMP / ISO)
- [x] Checklist de cumplimiento con estado en tiempo real
- [x] Firma con checkbox de confirmación
- [x] Hash SHA-256 inmutable al firmar
- [x] Timestamp de firma inmutable
- [x] Exportación PDF con header de color, firma y hash
- [x] Backup/restore JSON completo
- [x] Búsqueda full-text en entradas
- [x] Dark mode automático (prefers-color-scheme)
- [x] Bilingüe ES/EN con toggle
- [x] Responsive mobile-first

### Issues conocidos del MVP (a corregir en v1.1)
- [ ] `syncForm()` incompleto — al añadir material, se pierden textareas no-synced
- [ ] Tesseract carga desde CDN (requiere internet la primera vez)
- [ ] No hay PWA manifest — no instalable
- [ ] Una sola imagen por entrada (sin galería)
- [ ] Sin edición de entradas no firmadas (solo lectura tras guardar borrador)
- [ ] PDF no incluye imagen embebida
- [ ] Sin paginación en búsqueda (carga todo en memoria)
- [ ] Número de entrada `gnum()` puede colisionar si se importan datos de otro dispositivo

---

## v2 — React+Vite+TS App 🔧 ACTIVO (base completa 2026-05-17)

**Archivo:** `src/` → build en `dist/index.html`
**Stack:** Vite 5 + React 18 + TypeScript strict + Dexie + TrOCR + jsPDF + Zustand + Tailwind

### Features entregadas (2026-05-17)
- [x] `App.tsx` — DB init gate, splash screen, route guards
- [x] Todas las rutas wired: `/`, `/onboarding`, `/project/new`, `/project/:id`, `/entry/new`, `/entry/:id`, `/search`, `/settings`
- [x] `Search.tsx` — full-text con debounce 300ms
- [x] `Settings.tsx` — perfil, export/import JSON, danger zone
- [x] TrOCR pipeline completo: preprocessing → line detection → Web Worker → ONNX → join → parseOCR
- [x] `trocr.worker.ts` — ONNX aislado en worker scope
- [x] `trocr.ts` — ask() con ID protocol + preprocessImage + detectLines
- [x] Build sin errores TypeScript

### Pendiente (v2.1)
- [ ] Verificar TrOCR en producción (build) con WebGPU
- [ ] PWA manifest + service worker
- [ ] Cache modelo TrOCR en OPFS (offline tras primera descarga)
- [ ] Galería multi-imagen por entrada (actualmente 1)
- [ ] PDF con imagen embebida
- [ ] E2E tests con Playwright

---

## v1.1 — PWA + Polish ⏸ PARKED

**Target:** Julio 2026
**Stack:** Vanilla JS (mismo archivo `lablog.html` mejorado)

### Objetivo
Corregir deuda técnica del MVP y añadir instalabilidad offline. Sin migración de stack todavía.

### Tareas

**Bug fixes críticos**
- [ ] Fix `syncForm()`: sincronizar TODOS los campos antes de re-render
- [ ] Fix número de entrada: usar UUID prefix para evitar colisiones cross-device
- [ ] Fix: imagen no aparece en PDF exportado
- [ ] Fix: botón "Continuar de todos modos" en checklist ignora el estado real

**UX improvements**
- [ ] Galería de imágenes (hasta 3 por entrada)
- [ ] Edición de borradores no firmados
- [ ] Stats en home: entradas este mes, última actividad, proyectos activos
- [ ] Confirmación antes de borrar proyecto con entradas
- [ ] Toast mejorado: tipos (success/warning/error) con color
- [ ] Skeleton loaders en listas

**PWA (instalación offline)**
- [ ] Crear `manifest.json` embebido en HTML
- [ ] Service Worker para cache offline de la app
- [ ] Cache de Tesseract language files en IndexedDB (no CDN tras primera carga)
- [ ] Icono de app (SVG → PNG 192/512)

**Mejoras de distribución OCR**
- [ ] Añadir más keywords en español: `materiales:`, `reactivos:`, `equipos:`, `temp:`, `lote:`
- [ ] Detectar tablas simples en el texto OCR
- [ ] Confidence threshold: si < 70%, advertir al usuario
- [ ] Preview de imagen con zoom antes de procesar

---

## v1.2 — Vite + React Migration 📋 PLANIFICADO

**Target:** Septiembre 2026
**Stack:** Vite 5 + React 18 + TypeScript → vite-plugin-singlefile

### Objetivo
Migrar a stack profesional manteniendo el output de archivo único. Habilitar testing automatizado.

### Tareas

**Setup**
- [ ] `npm create vite@latest lablog -- --template react-ts`
- [ ] Configurar `vite-plugin-singlefile`
- [ ] Configurar Tailwind CSS 3
- [ ] Configurar TypeScript strict
- [ ] Configurar Playwright para E2E
- [ ] Configurar ESLint + Prettier

**Migración de lógica**
- [ ] Portar `NORMS` a `src/norms/index.ts` (tipado estricto)
- [ ] Portar `TR` translations a `src/i18n/translations.ts`
- [ ] Portar schema Dexie a `src/db/schema.ts` (con tipos TypeScript)
- [ ] Portar lógica de OCR a `src/modules/ocr/useOCR.ts` (hook con Web Worker)
- [ ] Portar export PDF a `src/modules/pdf/exportPDF.ts`
- [ ] Crear Zustand store en `src/store/useAppStore.ts`

**Migración de UI**
- [ ] Portar sistema de colores a Tailwind config (--cp, --ct, etc.)
- [ ] Crear componentes base: `Card`, `Badge`, `Button`, `Toast`, `Shell`
- [ ] Portar cada vista como componente React
- [ ] Wizard NewEntry con 4 steps como componentes separados

**Tests E2E**
- [ ] `full-flow.spec.ts`: crear proyecto → nueva entrada → firmar → export PDF
- [ ] `compliance.spec.ts`: verificar que checklist bloquea firma hasta completar
- [ ] `import-export.spec.ts`: export JSON → import → verificar integridad de hashes

**IA mejora distribución OCR**
- [ ] Integrar `@xenova/transformers` (on-device NLP) para mejorar parsing
- [ ] Clasificador de secciones: dado un párrafo, predecir campo destino
- [ ] Detección de fórmulas químicas y unidades (regex + NLP)

---

## v2.0 — Multi-device P2P Sync 📋 FUTURO

**Target:** Q1 2027

### Objetivo
Permitir que un equipo de laboratorio (3–5 personas) sincronice entradas entre dispositivos sin servidor central.

### Tecnología propuesta
- **WebRTC** via `PeerJS` o `simple-peer`
- **QR code** para emparejamiento inicial (sin servidor de señalización propio — usar PeerJS cloud gratis)
- **CRDT** (Conflict-free Replicated Data Types) para resolución de conflictos sin servidor
- Alternativa más simple: export/import via QR de JSON (menos elegante pero cero dependencias)

### Tareas (preliminares)
- [ ] Investigar viabilidad de `yjs` (CRDT) en contexto single-file
- [ ] Prototipo: sync de dos tabs/ventanas via BroadcastChannel (mismo dispositivo)
- [ ] Prototipo: QR code export de una sola entrada
- [ ] Definir protocolo de merge cuando dos usuarios editan el mismo proyecto

---

## v2.1 — Team Features 📋 FUTURO

**Target:** Q2 2027

- [ ] Plantillas de experimentos (guardar formulario como template reutilizable)
- [ ] Segunda firma (verificador) con timestamp separado
- [ ] Comentarios en entradas (locales, no sync)
- [ ] Historial de borradores (versionado pre-firma)
- [ ] Estadísticas del proyecto (gráfica de entradas por semana)

---

## v3.0 — Cloud opcional 📋 VISIÓN

**Target:** 2028

Solo si hay tracción demostrada (>1000 usuarios activos).

- Login opcional (magic link, sin password)
- Backup cifrado en la nube (AES-256, clave solo en dispositivo)
- Dashboard para PI (Principal Investigator)
- API de exportación para LIMS institucional
- Soporte multi-tenant para universidades

**Nota:** Este módulo es COMPLETAMENTE OPCIONAL. La app debe seguir funcionando 100% sin cloud.
