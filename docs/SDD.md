# LabLog — Software Design Document
**Versión:** 0.1 | **Fecha:** 2026-05-16 | **Autor:** Diego Pedraza
**Estilo:** Kayao SDD — documento vivo, actualizado en cada fase

---

## 1. Visión del producto

LabLog elimina la brecha entre "registrar en papel" y "cumplir normativa regulatoria" sin curva de aprendizaje.

**Propuesta de valor en una frase:**
*Toma una foto de tus notas, LabLog las convierte en un registro GLP/GMP/ISO firmado y auditado — sin servidor, sin cuenta, sin suscripción.*

---

## 2. Personas de usuario

### Persona A — María, PhD student (usuario principal)
- **Contexto:** Biología molecular, universidad pública CDMX
- **Dolor:** Su director le pide GLP. Ella anota en cuaderno espiral. Al final del semestre transcribe todo a Google Docs. Pierde datos, pierde tiempo.
- **Lo que valora:** Rapidez. No quiere aprender una herramienta compleja.
- **Dispositivo:** Laptop + celular Android barato

### Persona B — Carlos, QC Técnico (usuario secundario)
- **Contexto:** Control de calidad, farmacéutica mediana, Guadalajara
- **Dolor:** Las auditorías GMP requieren registros con segunda firma y número de lote. Lo hacen en papel y escaneado.
- **Lo que valora:** Cumplimiento demostrable. PDF con firma para el auditor.
- **Dispositivo:** Tablet compartida del laboratorio (Windows)

### Persona C — Andrés, Investigador independiente (edge case)
- **Contexto:** Consultor CRO, trabaja solo desde casa
- **Dolor:** No puede pagar Benchling ($1200/año para 1 persona no tiene sentido)
- **Lo que valora:** Gratis. Que funcione. Que produzca documentos creíbles.
- **Dispositivo:** Mac personal

---

## 3. User flows críticos

### Flow 1: Primera vez (onboarding → primer registro)
```
Abre app → Onboarding (nombre + normativa) → Home vacío →
"Nuevo Proyecto" → Nombre + normativa → Proyecto creado →
FAB "+" → Nuevo Entrada → (Step 0) Captura foto →
OCR → "Distribuir texto" → (Step 1) Formulario pre-llenado →
Ajustar campos → (Step 2) Checklist → marcar todos →
(Step 3) Firma → Confirmar → ✓ Entrada guardada
```
**Tiempo objetivo:** < 5 minutos para el primer registro

### Flow 2: Registro rápido (usuario habitual)
```
Abre app → Proyecto activo → FAB "+" →
"Omitir" captura → Formulario → Llenar campos →
Checklist → Firmar → Done
```
**Tiempo objetivo:** 2–3 minutos

### Flow 3: Auditoría / revisión
```
Proyecto → Lista de entradas → Tap en entrada →
Ver detalle → "↓ PDF" → PDF auditado descargado
```
**Tiempo objetivo:** < 30 segundos por entrada

### Flow 4: Backup y migración
```
Ajustes → "Exportar todos los datos (JSON)" →
[nuevo dispositivo] Ajustes → "Importar datos (JSON)" →
Todos los proyectos y entradas restaurados
```

---

## 4. Design system

### Tokens de color
```css
/* Principal (violeta científico) */
--cp: #534AB7;      /* primario */
--cpl: #EEEDFE;     /* primario light */

/* Success (verde lab) */
--ct: #1D9E75;
--ctl: #E1F5EE;

/* Warning (ámbar) */
--ca: #BA7517;
--cal: #FAEEDA;

/* Error (rojo) */
--cr: #A32D2D;
--crl: #FCEBEB;

/* Superficies */
--bg: #F7F6F2;      /* background */
--sur: #FFFFFF;     /* surface */
--bdr: #E2DFD6;     /* border */
--tx: #1A1A18;      /* text primary */
--tx2: #5F5E5A;     /* text secondary */
--tx3: #9B9990;     /* text tertiary */
```

### Tipografía
- **Family:** System stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica`)
- **Base:** 15px / 1.55 line-height
- **Labels:** 11px / 700 / uppercase / letter-spacing: 0.04em
- **Badges:** 10px / 700

### Radios
- Cards: `--rad: 10px`
- Inputs/buttons: `--rsm: 6px`

### Layout
- Max-width app: 700px (centrado) — mobile-first pero no solo mobile
- Padding de página: 16px
- Gap entre cards: 10px

### Componentes clave

**Card** — contenedor con borde, padding 16px, radius 10px
**Badge** — pastilla de normativa (GLP verde / GMP violeta / ISO ámbar)
**Shell** — topbar sticky + page content + bottom nav fijo
**Wizard steps** — pills horizontales con estado (pending / active / done)
**OCR zone** — drop zone con dashed border, estados: idle / drag / processing
**Checklist item** — checkbox + texto, border-bottom separador

---

## 5. Arquitectura técnica (resumen ejecutivo)

Ver `ENGRAM/01_ARCHITECTURE.md` para el detalle completo.

**Principio:** Todo ocurre en el dispositivo. Sin requests externos durante el uso normal.

```
[Foto/imagen] → [Tesseract OCR on-device] → [Texto] →
[Distribución en campos] → [Formulario estructurado] →
[Checklist normativo] → [SHA-256 hash] → [Firma] →
[PDF local] + [IndexedDB] + [Backup JSON]
```

---

## 6. Quality gates por fase

### v1.1 — PWA + Polish
- [ ] Lighthouse PWA score > 80
- [ ] App instalable desde Chrome Android e iOS Safari
- [ ] Funciona offline tras primera carga
- [ ] `syncForm()` correctamente sincroniza todos los campos
- [ ] PDF incluye imagen embebida
- [ ] Manual smoke test: 5 minutos de uso real en móvil

### v1.2 — Vite + React
- [ ] Build output: un solo `index.html` < 2MB
- [ ] TypeScript: 0 errores en strict mode
- [ ] Playwright E2E: 3 suites pasan al 100%
- [ ] Lighthouse performance mobile > 85
- [ ] Verificación: hashes SHA-256 de entradas del MVP siguen siendo válidos
- [ ] Bilingüe: test automatizado que todas las keys de TR tienen ES y EN

### v2.0 — P2P Sync
- [ ] Sync entre 2 dispositivos < 5 segundos (red local)
- [ ] Merge de conflictos sin pérdida de datos
- [ ] Sin servidor centralizado requerido

---

## 7. Estrategia de deployment

### Distribución actual (MVP)
- Archivo `lablog.html` — compartido por email, WhatsApp, GitHub release
- Sin hosting requerido

### Distribución v1.2+
```
GitHub Actions → build → vite-plugin-singlefile → dist/index.html
                         ↓
              GitHub Releases (descarga directa)
              GitHub Pages (URL pública)
              Netlify (alternativa, cero config)
```

### URL objetivo
`lablog.app` o `lablog.io` (pendiente de registrar dominio)

### Proceso de release
```bash
# 1. Bump version en package.json
# 2. Update ENGRAM/02_PHASES.md y ENGRAM/04_DEVLOG.md
# 3. Build + quality gates
npm run build && npm run test:e2e

# 4. Tag en git
git tag v1.1.0 && git push --tags

# 5. GitHub Actions hace el release automático
# 6. Update "Estado rápido" en ENGRAM/MASTER.md
```

---

## 8. Métricas de éxito

### v1.0 → v1.1
- 100 descargas del HTML en los primeros 30 días
- Al menos 5 issues/feedback en GitHub

### v1.2 → v2.0
- 500 usuarios activos mensuales
- NPS > 70 en encuesta a usuarios (Google Form)
- Al menos 1 universidad adoptando como herramienta oficial

### v3.0 (cloud)
- 2000 MAU
- 50 teams activos (sync P2P en uso)
- Revenue de cloud tier para sostener desarrollo

---

*Este documento es vivo. Actualizar la sección relevante al completar cada fase.*
