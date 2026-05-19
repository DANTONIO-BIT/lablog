# ENGRAM — Memoria Persistente de LabLog
**Creado:** 2026-05-16 | Sistema de memoria para desarrollo continuo

---

## Índice de archivos ENGRAM

| Archivo | Contenido | Actualizar cuando... |
|---------|-----------|----------------------|
| `00_DNA.md` | Identidad del producto, visión, diferenciadores | Raramente — solo si cambia el producto radicalmente |
| `01_ARCHITECTURE.md` | Decisiones técnicas de arquitectura, diagramas | Se toma una decisión arquitectural nueva |
| `02_PHASES.md` | Roadmap completo, estado de cada fase | Se completa una feature o cambia el plan |
| `03_DECISIONS.md` | Log de decisiones con fecha y razonamiento | Cualquier decisión no obvia |
| `04_DEVLOG.md` | Diario de sesiones de desarrollo | Al inicio/fin de cada sesión |

---

## Regla de uso

**Al empezar una sesión**: leer `04_DEVLOG.md` (última entrada) + `02_PHASES.md` (fase actual).
**Al terminar una sesión**: actualizar `04_DEVLOG.md` con lo hecho y próximos pasos.
**Al tomar una decisión técnica**: registrar en `03_DECISIONS.md`.

---

## Estado rápido (actualizar cada sesión)

```
Última sesión : 2026-05-17
Fase activa   : v2 React app — OCR 3-tier system completo
Completado    : Ollama local + OpenRouter cloud + TrOCR fallback con selección auto
Próxima tarea : Probar OCR tiers end-to-end + PWA manifest + cache OPFS
Bloqueadores  : Ninguno (Ollama requiere OLLAMA_ORIGINS="*" del usuario)
```
