# Arquitectura Y Evolución (Actual)

Este documento reemplaza el historial largo y deja el estado vigente.

## Qué ya está consolidado

- Ruteo canónico por App Router dinámico (`/{faculty}/{career}/{view}`).
- Catálogo declarativo en `data/faculties/index.json`.
- Resolución de vistas/rulesets con `careerCatalogResolver` y `viewRegistry`.
- Compatibilidad legacy de rutas preservada.

## Qué sigue siendo explícito

- Registro manual de datasets en `lib/dataRegistry.ts`.
- Algunas reglas legacy en configuración curricular para compatibilidad.

## Flujo base

1. URL dinámica.
2. Resolución de vista (kind, file, ruleset, relaciones).
3. Carga de dataset (coursemap u homologaciones).
4. Construcción de `curriculumConfig`.
5. Render en `PensumShell`.

## Estado general

- Funcionalidad actual estable.
- Extensible por catálogo + datasets.
- Deuda técnica controlada y visible en `CHECKLIST_PROXIMOS_PASOS.md`.
