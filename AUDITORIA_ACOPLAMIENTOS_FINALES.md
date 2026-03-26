# Auditoría De Acoplamientos (Estado Actual)

Lista corta de acoplamientos importantes que aún existen.

## Acoplamientos críticos

1. Registro estático de datasets en `lib/dataRegistry.ts`.
2. Dependencia de convenciones de catálogo (`file`, `ruleset`, `kind`) para resolver vistas.

## Acoplamientos medios

1. Compatibilidad legacy en rutas y fallbacks de configuración.
2. Lógica de homologaciones sensible al ruleset.

## Qué hacer al intervenir

- Cambiar catálogo y datasets juntos.
- Verificar claves `{faculty}/{career}/{file}.json`.
- Validar build y pruebas antes de cerrar cambios.
