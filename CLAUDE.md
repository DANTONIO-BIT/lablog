# LabLog — Cuaderno de Laboratorio Digital
**Iniciado:** 2026-05-16 | **Autor:** Diego Pedraza | **Stack:** Vite + React 18 + TS → single HTML

---

## Qué es este proyecto

ELN (Electronic Lab Notebook) 100% client-side. Sin servidor, sin cuenta, sin suscripción.
Primer ELN hispanohablante con normativa integrada (GLP / GMP / ISO 9001).
Diferenciador: es un archivo HTML que abre en cualquier navegador sin instalación.

**Target:** laboratorios universitarios y CROs en LATAM de 3–20 personas que no pueden pagar Benchling.

---

## Estado actual

| Versión | Archivo | Estado |
|---------|---------|--------|
| v1.0 MVP | `lablog.html` | ✅ Funcional, producción |
| v2.0 | `src/` (React + Vite) | 🔧 En construcción |

**MVP features**: OCR on-device → formulario estructurado → checklist normativo → firma digital SHA-256 → PDF auditado → backup JSON bilingüe ES/EN.

---

## Stack de desarrollo (v2)

```
Vite 5 + React 18 + TypeScript strict
vite-plugin-singlefile        → output: un solo .html deployable
Dexie.js                      → IndexedDB (igual que MVP)
Tesseract.js                  → OCR client-side (igual)
jsPDF                         → export PDF (igual)
Zustand                       → state global
Tailwind CSS 3                → estilos
GSAP                          → animaciones (NUNCA animar state React — solo refs)
Playwright                    → testing E2E
```

---

## Reglas absolutas de este proyecto

1. **Sin backend nunca** — ni fetch, ni endpoints, ni auth servers
2. **Output = un archivo HTML** — todo inlineado o bundleado
3. **Entradas firmadas son inmutables** — nunca modificar `signed: true`
4. **Bilingüe obligatorio** — todo texto visible al usuario tiene clave en `TR.es` y `TR.en`
5. **Comentarios de código en inglés**
6. **Arrow functions siempre**
7. **Nunca animar state de React** — siempre refs + GSAP
8. **SHA-256 hash** se calcula sobre el entry completo sin las imágenes (base64 omitido)

---

## Arquitectura de datos (IndexedDB via Dexie)

```typescript
settings   : { key: string, value: any }
projects   : { ++id, name, norm: 'GLP'|'GMP'|'ISO', desc, created: ISO }
entries    : { ++id, projectId, date, signed: bool, signedAt, hash, ...fields }
```

---

## Normativas integradas

| Código | Norma completa | Checklist items |
|--------|----------------|-----------------|
| GLP | Buenas Prácticas de Laboratorio (OCDE/FDA) | 7 |
| GMP | Buenas Prácticas de Manufactura (ICH Q7/EU GMP) | 8 |
| ISO | ISO 9001:2015 SGC | 6 |

---

## Protocolo antes de tocar código

1. Leer `ENGRAM/03_DECISIONS.md` — decisiones arquitecturales tomadas
2. Leer `ENGRAM/04_DEVLOG.md` — última sesión y próximos pasos
3. Consultar `docs/SDD.md` para contexto de fase actual
4. Revisar `package.json` si existe (confirmar versiones exactas)

---

## Calidad y deploys

```bash
# Dev
npm run dev

# Build → single HTML
npm run build         # → dist/index.html (standalone)

# Tests E2E
npx playwright test

# Deploy (GitHub Pages)
npm run deploy        # scripts/deploy.sh → gh-pages branch

# Verify integrity
node scripts/verify-hashes.js   # comprueba SHA-256 de entradas en backup JSON
```

**Quality gates antes de release:**
- [ ] Playwright E2E: flujo completo (crear proyecto → OCR → formulario → firma → PDF)
- [ ] Verificar que entradas firmadas previas mantienen hash correcto
- [ ] Test bilingüe: todas las claves TR presentes en ES y EN
- [ ] Lighthouse score mobile > 90
- [ ] Sin dependencias de CDN externo en el build final

---

## Fases de desarrollo

Ver `ENGRAM/02_PHASES.md` para roadmap completo y estado actual.
Ver `docs/SDD.md` para diseño técnico detallado.
