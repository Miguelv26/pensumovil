# PensuMovil

Aplicación web para planear pensums con prerrequisitos, créditos, homologaciones y persistencia local.

## Estado actual

- Framework: Next.js 16 + React 19 + TypeScript.
- Build validado: `npm run build` genera 23 rutas estáticas.
- Rutas canónicas activas:
  - `/`
  - `/{faculty}`
  - `/{faculty}/{career}`
  - `/{faculty}/{career}/{view}`
- Rutas legacy mantenidas por compatibilidad:
  - `/nuevo`, `/antiguo`, `/homologaciones`, `/pensumovil/*`

## Carreras y vistas registradas hoy

- `ingenieria/isis`
  - `2025`
  - `2026`
  - `antiguo`
  - `homologaciones`
- `ingenieria/test-carrera`
  - `2024`

Fuente de verdad: `data/faculties/index.json`.

## Estructura técnica clave

- Enrutamiento: `app/[faculty]/[career]/[view]/page.tsx`
- Catálogo y resolución de vistas: `lib/careerCatalogResolver.ts`, `lib/viewRegistry.ts`
- Carga de cursos: `lib/curriculum.ts`
- Carga de homologaciones: `lib/homologations.ts`
- Registro de datasets importados: `lib/dataRegistry.ts`
- Configuración curricular: `lib/curriculumConfig.ts`
- UI principal: `components/PensumShell.tsx`, `components/CourseMap.tsx`

## Desarrollo

```bash
npm install
npm run dev
```

## Verificación rápida

```bash
npm run build
npm run test:run
```

## Agregar o editar una carrera

- Guía operativa: `AGREGAR_CARRERA.md`
- Ejemplo completo: `EJEMPLO_AGREGAR_CARRERA_ECONOMIA.md`

## Documentos útiles

- Inicio rápido: `QUICK_START.md`
- Mapa técnico: `MAPA_RAPIDO.md`
- Checklist de trabajo pendiente: `CHECKLIST_PROXIMOS_PASOS.md`
