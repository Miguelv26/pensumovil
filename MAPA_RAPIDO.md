# Mapa Rápido

## Carpetas principales

- `app/`: rutas Next.js (canónicas y legacy).
- `components/`: UI y modales.
- `data/faculties/`: catálogo y datasets JSON.
- `lib/`: resolución de catálogo, reglas, carga de datos, storage.
- `lib/services/`: servicios de validación y homologación.
- `lib/__tests__/`: pruebas unitarias.

## Flujo de una vista

1. Usuario entra a `/{faculty}/{career}/{view}`.
2. `app/[faculty]/[career]/[view]/page.tsx` resuelve la vista.
3. Se carga dataset de cursos desde `lib/curriculum.ts`.
4. Si aplica, se carga homologación desde `lib/homologations.ts`.
5. Se crea `curriculumConfig` con `lib/curriculumConfig.ts`.
6. `components/PensumShell.tsx` renderiza `CourseMap` u homologaciones.

## Archivos que más se tocan al ampliar carreras

- `data/faculties/index.json`
- `data/faculties/{faculty}/{career}/*.json`
- `lib/dataRegistry.ts`

## Comandos base

```bash
npm run dev
npm run build
npm run test:run
```
