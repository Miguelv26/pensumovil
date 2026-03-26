# Auditoría De Arquitectura (Resumen Vigente)

Se eliminó el contenido histórico extenso para evitar desalineación.

## Hallazgos actuales relevantes

- El proyecto funciona y builda correctamente.
- La ampliación de carreras depende de:
  - `data/faculties/index.json`
  - datasets JSON
  - `lib/dataRegistry.ts`
- Hay rutas legacy activas por compatibilidad.

## Riesgos técnicos prioritarios

1. Registro incompleto de datasets en `lib/dataRegistry.ts`.
2. Cambios en homologaciones sin validar reglas de créditos.
3. Cambios grandes en `CourseMap` sin pruebas suficientes.

## Recomendación práctica

Mantener el flujo de validación obligatorio:

```bash
npm run build
npm run test:run
```
