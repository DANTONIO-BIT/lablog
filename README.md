# LabLog — Cuaderno de Laboratorio Digital

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Made with Vite](https://img.shields.io/badge/built_with-Vite_5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Offline first](https://img.shields.io/badge/offline-first-4CAF50)](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)

**El primer ELN hispanohablante 100% client-side.** Sin servidor, sin cuenta, sin suscripción. Abre el archivo HTML en cualquier navegador y funciona.

> Electronic Lab Notebook (ELN) for GLP / GMP / ISO 9001 compliance — offline-first, single HTML file, Spanish-first UI with full English support.

---

## ¿Qué es?

LabLog digitaliza el cuaderno de laboratorio con normativa integrada. Toda la lógica corre en el navegador: los datos nunca salen del dispositivo del usuario.

**Target:** Laboratorios universitarios y CROs en LATAM de 3–20 personas que no pueden pagar Benchling ($20k+/año).

### Diferenciadores clave

| Feature | LabLog | Benchling | LabArchives |
|---|---|---|---|
| Sin servidor | ✅ | ❌ | ❌ |
| Sin cuenta | ✅ | ❌ | ❌ |
| Archivo único portable | ✅ | ❌ | ❌ |
| Dictado manos-libre | ✅ | ❌ | ❌ |
| GLP + GMP + ISO integrados | ✅ | Parcial | ❌ |
| Precio | Gratis | $20k+/año | $12+/mes |
| Español nativo | ✅ | ❌ | ❌ |

---

## Stack

```
Vite 5 + React 18 + TypeScript strict
PGlite (PostgreSQL en el browser via WASM)
Zustand — estado global
Tailwind CSS 3 — estilos
GSAP — animaciones
Tesseract.js — OCR client-side
jsPDF — export PDF
vite-plugin-singlefile — output: un único .html deployable
Web Speech API — dictado de voz manos-libre
```

---

## Uso directo (sin instalar nada)

> **Descarga `lablog.html` de la última release → ábrelo en el navegador → listo.**

No requiere internet, servidor, cuenta, ni instalación.  
Chrome o Firefox recomendados para OCR y dictado de voz.

---

## Desarrollo local

```bash
git clone https://github.com/YOUR_USERNAME/lablog.git
cd lablog
pnpm install
pnpm dev           # → http://localhost:5173
```

### Build → archivo HTML único

```bash
pnpm build
# → dist/index.html  (~39 MB standalone, incluye PGlite WASM inlineado)
# → dist/trocr.worker-*.js  (~512 KB, solo para OCR offline avanzado — opcional)
```

> El `index.html` funciona solo. El worker de TrOCR es opcional: sin él, el OCR usa Tesseract.js (ya inlineado en el HTML).

---

## Flujo de uso

```
1. Crear proyecto  →  elegir normativas (GLP / GMP / ISO — combinables)
2. Nueva entrada   →  dictado de voz guiado (manos-libre) o texto
3. Formulario      →  materiales, equipos, condiciones ambientales
4. Checklist       →  verificación normativa unificada automática
5. Firma digital   →  SHA-256 inmutable — entrada bloqueada
6. Export          →  PDF auditado + backup JSON bilingüe ES/EN
```

### Dictado manos-libre

LabLog guía el dictado sección por sección con síntesis de voz. El investigador habla y el app avanza automáticamente por silencio — sin tocar la pantalla.

Comandos de voz disponibles: `"siguiente"` · `"omitir"` · `"atrás"` · `"repetir"`

---

## Normativas soportadas

| Código | Norma | Checklist |
|--------|-------|-----------|
| GLP | Buenas Prácticas de Laboratorio (OCDE/FDA) | 7 ítems |
| GMP | Buenas Prácticas de Manufactura (ICH Q7 / EU GMP) | 8 ítems |
| ISO | ISO 9001:2015 SGC | 6 ítems |

Los proyectos pueden combinar normativas (ej: GLP + GMP). El checklist unificado fusiona los requisitos y deduplica los ítems compartidos.

---

## Estructura del proyecto

```
src/
├── components/ui/     # Button, Badge, LabText, Card…
├── db/                # PGlite + migraciones
├── i18n/              # Strings ES / EN
├── modules/
│   ├── ocr/           # Tesseract.js + Ollama + OpenRouter
│   ├── pdf/           # jsPDF export
│   └── voice/         # Web Speech API + parser avanzado
├── norms/             # Definiciones GLP / GMP / ISO
├── store/             # Zustand app store
├── views/             # Pages y wizard de nueva entrada
│   └── NewEntry/      # StepCapture → StepForm → StepChecklist → StepSign
└── workers/           # TrOCR Web Worker (ONNX)
```

---

## OCR — tres niveles

| Tier | Motor | Requiere |
|------|-------|----------|
| 1 | Ollama local (llava-phi3, llava…) | Ollama corriendo con `OLLAMA_ORIGINS="*"` |
| 2 | OpenRouter (cloud) | API key |
| 3 | Tesseract.js (offline) | Nada — funciona en el navegador |

**El método principal de entrada es el dictado de voz.** La foto es evidencia adjunta opcional; el OCR extrae texto de documentos impresos si se necesita.

---

## Arquitectura de datos

```
IndexedDB (PGlite / WASM PostgreSQL)
├── settings   { key, value }
├── projects   { id, name, norms[], description, created_at }
└── entries    { id, projectId, norms[], title, objective, procedure,
                 observations, conclusions, deviations, materials[],
                 equipment[], env, checklist, signed, hash, … }
```

Las entradas firmadas son **inmutables**: el hash SHA-256 se calcula sobre todos los campos de texto (base64 de imágenes excluido) y no puede ser alterado.

---

## Variables de entorno (opcionales)

```bash
# Solo para OCR cloud — no requerido
VITE_OPENROUTER_KEY=sk-...
```

---

## Contribuir

Lee [CONTRIBUTING.md](./CONTRIBUTING.md) para el flujo completo de PR y quality gates.  
Lee [AGENTS.md](./AGENTS.md) para instrucciones específicas del proyecto antes de abrir un PR.

**Quality gates antes de PR:**
- [ ] `pnpm build` sin errores TypeScript → `dist/index.html` único
- [ ] `pnpm lint` limpio (zero warnings)
- [ ] Flujo completo manual: crear proyecto → dictado → formulario → checklist → firma → PDF
- [ ] Verificar bilingüe: todas las keys de `TR` presentes en ES y EN

---

## Licencia

MIT — ver [LICENSE](./LICENSE)
