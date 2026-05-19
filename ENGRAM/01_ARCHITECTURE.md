# 01 — Arquitectura Técnica
**Última revisión:** 2026-05-17

---

## Principio rector

> Todo debe funcionar offline, en cualquier dispositivo, sin instalación, como un archivo.

---

## Stack canónico (v2.0)

```
┌─────────────────────────────────────────────────────────┐
│                     OUTPUT                               │
│              dist/index.html (standalone)                │
│         (todo inlineado via vite-plugin-singlefile)      │
└─────────────────┬───────────────────────────────────────┘
                  │ build
┌─────────────────┴───────────────────────────────────────┐
│                   BUILD TOOLCHAIN                        │
│  Vite 5 + vite-plugin-singlefile                        │
│  TypeScript strict mode                                  │
│  Tailwind CSS 3 (purgado en build)                      │
└────────────┬────────────────────┬───────────────────────┘
             │                    │
┌────────────┴──────┐    ┌───────┴──────────────────────┐
│   UI LAYER        │    │   DATA LAYER                  │
│   React 18        │    │   Dexie.js (IndexedDB)        │
│   Zustand         │    │   Schema v1 (migraciones)     │
│   GSAP (refs)     │    │                               │
└────────────┬──────┘    └───────────────────────────────┘
             │
┌────────────┴────────────────────────────────────────────┐
│                  FEATURE MODULES                         │
│  OCR Engine      → TrOCR (Web Worker) + Tesseract.js   │
│  PDF Export      → jsPDF                                │
│  Crypto          → Web Crypto API (SHA-256 nativo)      │
│  i18n            → objeto TR plano (ES/EN)              │
│  Compliance      → módulo NORMS (GLP/GMP/ISO)           │
└─────────────────────────────────────────────────────────┘
```

---

## Estructura de directorios (v2 target)

```
Lab_AIBook_opensource/
├── CLAUDE.md                   # Instrucciones para Claude
├── ENGRAM/                     # Memoria de desarrollo
├── docs/
│   └── SDD.md                  # Software Design Document
├── .opencode/
│   └── config.json             # Configuración de agentes OpenCode
├── lablog.html                 # MVP v1.0 estable (no tocar sin motivo)
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── playwright.config.ts
├── scripts/
│   ├── deploy.sh               # → gh-pages
│   └── verify-hashes.js        # Verificar integridad SHA-256
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── i18n/
│   │   └── translations.ts     # TR object tipado
│   ├── norms/
│   │   └── index.ts            # NORMS config (GLP/GMP/ISO)
│   ├── db/
│   │   ├── schema.ts           # Dexie schema y tipos
│   │   └── db.ts               # Instancia singleton
│   ├── store/
│   │   └── useAppStore.ts      # Zustand store
│   ├── workers/
│   │   └── trocr.worker.ts     # Web Worker aislado — ONNX corre aquí
│   ├── modules/
│   │   ├── ocr/
│   │   │   ├── useOCR.ts       # Hook público + parseOCR + cleanOCR
│   │   │   └── trocr.ts        # Image preprocessing + line detection + ask()
│   │   ├── pdf/
│   │   │   └── exportPDF.ts    # Generación de PDF
│   │   └── compliance/
│   │       └── checker.ts      # Validación de normativa
│   ├── views/
│   │   ├── Home.tsx
│   │   ├── NewProject.tsx
│   │   ├── Project.tsx
│   │   ├── NewEntry/
│   │   │   ├── index.tsx
│   │   │   ├── StepCapture.tsx
│   │   │   ├── StepForm.tsx
│   │   │   ├── StepChecklist.tsx
│   │   │   └── StepSign.tsx
│   │   ├── EntryView.tsx
│   │   ├── Search.tsx
│   │   └── Settings.tsx
│   └── components/
│       ├── Shell.tsx           # Topbar + Bottomnav
│       ├── Card.tsx
│       ├── Badge.tsx
│       └── Toast.tsx
└── tests/
    └── e2e/
        ├── full-flow.spec.ts   # OCR → firma → PDF
        ├── compliance.spec.ts  # Checklist validation
        └── import-export.spec.ts
```

---

## Decisiones de arquitectura clave

### Pipeline OCR de escritura manuscrita (TrOCR)

```
File (image)
  ↓ preprocessImage()     — canvas upscale, contrast, grayscale, histogram normalization
  ↓ detectLines()          — horizontal projection density → smooth → threshold → merge → [{y1,y2}]
  ↓ cropLine()             — per-line canvas crop → dataURL
  ↓ ask('recognize', url)  — postMessage al Web Worker con ID único
       ↓ [Web Worker]
       ↓ pipeline('image-to-text', 'Xenova/trocr-small-handwritten')
       ↓ ONNX Runtime Web (device: 'auto' → WebGPU | WASM)
       ↓ generated_text[]
  ↓ join lines → cleanOCR() → parseOCR() → ParsedOCR
```

**Por qué Web Worker para ONNX:**
`onnxruntime-web` está webpack-bundleado internamente. En el hilo principal con Vite ESM, el orden de inicialización del módulo rompe `registerBackend()`. En el scope de un worker (`no window`, `no document`), ONNX inicializa correctamente.

**Por qué `device: 'auto'`:**
WebGPU cuando disponible (~100-300ms/línea) vs WASM fallback (~2-30s/línea). La diferencia puede ser de 10x.

**Protocolo message-passing `ask()`:**
```typescript
const ask = <T>(type: string, payload = {}): Promise<T> => new Promise((resolve, reject) => {
  const id = ++_msgId;  // SIEMPRE capturar DESPUÉS del increment
  // payload NO debe contener 'id' — el spread lo sobreescribiría
  worker.postMessage({ type, id, ...payload });
  // handler filtra por r.id === id
});
```

---

### Por qué vite-plugin-singlefile
El diferenciador de LabLog es ser "un archivo HTML". Con Vite normal el output son múltiples archivos. `vite-plugin-singlefile` inlinea todo (JS, CSS, assets) en un solo `index.html`. El archivo resultante es ~800KB-1.2MB con Tesseract lazy-loaded.

### vite.config.ts — configuración crítica

```typescript
server: {
  headers: {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'credentialless',
    // Requerido para SharedArrayBuffer (Tesseract WASM + ONNX multithreading)
    // 'credentialless' permite cargar modelo desde HuggingFace CDN sin CORS headers
  }
},
optimizeDeps: {
  exclude: ['@electric-sql/pglite', '@huggingface/transformers', 'onnxruntime-web', 'onnxruntime-node'],
  // ^ Manejan su propio WASM — NO pre-bundlear
  include: ['tesseract.js'],
  // ^ CJS (src/index.js usa require()) — Vite debe pre-bundlear a ESM
},
worker: { format: 'es' },  // necesario para import en workers
```

### Por qué no usar Tesseract CDN en producción
El MVP usa Tesseract desde CDN, lo que requiere internet para la primera carga. En v2, Tesseract se bundlea con lazy import y los language data files se cachean en IndexedDB la primera vez.

### Por qué Zustand y no Redux/Context
Estado de la app es relativamente simple (usuario, proyecto activo, entrada en progreso). Zustand es 2KB, sin boilerplate, y funciona bien con React 18 concurrent features.

### Por qué TypeScript strict
El schema de entradas de laboratorio es crítico — una entrada con `signed: true` no puede tener campos undefined. TS strict previene bugs en producción donde el costo es perder datos de investigación.

### Modelo de hash SHA-256
```typescript
// Calculado sobre el entry sin las imágenes (base64 sería demasiado grande)
const hashPayload = { ...entry, images: [] };
const hash = await sha256(JSON.stringify(hashPayload));
```
Este hash va al PDF, a la firma, y es verificable offline con cualquier herramienta SHA-256.

---

## Schema de base de datos (Dexie v1)

```typescript
interface Settings {
  key: string;
  value: UserProfile | any;
}

interface Project {
  id?: number;
  name: string;
  norm: 'GLP' | 'GMP' | 'ISO';
  desc: string;
  created: string; // ISO 8601
}

interface Entry {
  id?: number;
  projectId: number;
  projectName: string;
  norm: 'GLP' | 'GMP' | 'ISO';
  entryNum: string;          // "01-2026-0001"
  date: string;              // ISO 8601 — inmutable tras firma
  author: string;
  authorTitle: string;
  title: string;
  objective: string;
  materials: Material[];
  equipment: Equipment[];
  env: EnvConditions;
  procedure: string;
  observations: string;
  deviations: string;
  conclusions: string;
  references: string;
  // GMP específicos
  batch: string;
  productCode: string;
  operator: string;
  verifier: string;
  mfgStep: string;
  // ISO específicos
  docNum: string;
  processRef: string;
  revision: string;
  ncRef: string;
  // Firma
  checklist: Record<string, boolean>;
  images: string[];          // base64 — excluidas del hash
  signed: boolean;
  signedAt: string | null;   // ISO 8601
  hash: string;              // SHA-256
}
```

---

## Compatibilidad de navegadores objetivo

| Browser | Versión mínima | Razón del límite |
|---------|----------------|------------------|
| Chrome/Edge | 90+ | Web Crypto API, IndexedDB |
| Firefox | 88+ | Tesseract WebAssembly |
| Safari | 15+ | Web Crypto, ES2020 |
| Mobile Safari | iOS 15+ | Sin excepción |
| Chrome Android | 90+ | Camera capture |
