# Guía De Intervenciones

Documento operativo para cambios sin romper funcionalidad.

## Orden recomendado

1. Cambiar datos y catálogo (`data/faculties/*`, `index.json`).
2. Registrar datasets en `lib/dataRegistry.ts`.
3. Ajustar reglas/configuración (`lib/curriculumConfig.ts`, `lib/careerRulesetConfigRegistry.ts`) solo si hace falta.
4. Validar build y pruebas.

## Regla de seguridad

Siempre ejecutar después de cambios:

```bash
npm run build
npm run test:run
```

## Zonas sensibles

- `lib/dataRegistry.ts`: si falta un registro, la vista falla en runtime.
- `lib/homologations.ts`: lógica de créditos de homologación.
- `components/CourseMap.tsx`: componente grande con mucha interacción.
- `lib/storage.ts`: afecta persistencia de usuarios.

## Criterio para aceptar cambios

- Build en verde.
- Sin regresión en rutas `2025`, `2026`, `antiguo`, `homologaciones`.
- Sin errores de TypeScript.
