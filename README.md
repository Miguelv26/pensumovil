# PensuMovil

Aplicación web para planear pensums con prerrequisitos, créditos, homologaciones y persistencia local.

## Estado actual

- Framework: Next.js 16 + React 19 + TypeScript.
- Build validado: `npm run build` genera 263 rutas estáticas.
- Rutas canónicas activas:
  - `/`
  - `/{faculty}`
  - `/{faculty}/{career}`
  - `/{faculty}/{career}/{view}`
- Rutas legacy mantenidas por compatibilidad:
  - `/nuevo`, `/antiguo`, `/homologaciones`, `/pensumovil/*`

## Carreras y vistas registradas hoy

11 facultades, 43 carreras y 77 vistas de pensum.

| Facultad | `id` | Carreras |
|---|---|---|
| Ingeniería | `ingenieria` | `isis`, `iqui`, `civil`, `ambiental`, `iind`, `ibio`, `ielc`, `iele`, `imec` |
| Administración | `administracion` | `administracion` |
| Economía | `economia` | `economia` (2 alternativas terminales) |
| Ciencias | `ciencias` | `biologia`, `fisica`, `geociencias`, `matematicas`, `microbiologia`, `quimica` |
| Medicina | `medicina` | `medicina` |
| Arquitectura y Diseño | `arqdis` | `arquitectura`, `diseno` |
| Artes y Humanidades | `artehum` | `arte`, `historia-del-arte`, `literatura`, `musica` (18 vistas), `narrativas-digitales` |
| Interdisciplinares | `interdisciplinar` | `data` |
| Derecho | `derecho` | `derecho` |
| Ciencias Sociales | `ciencias-sociales` | `antropologia`, `ciencia-politica`, `estudios-globales`, `filosofia`, `historia`, `lenguas-y-cultura` (6 vistas), `psicologia` |
| Educación | `educacion` | 9 licenciaturas: `licenciatura-artes`, `-biologia`, `-educacion-infantil`, `-espanol-filologia`, `-filosofia`, `-fisica`, `-historia`, `-matematicas`, `-quimica` |

Vistas de Ingeniería:

- `ingenieria/isis`: `2025`, `2026`, `2026-precalculo`, `antiguo`, `homologaciones`
- `ingenieria/iqui`: `2026-diferencial`, `2026-precalculo`, `2025-diferencial`, `2025-precalculo`, `2021`
- `ingenieria/civil`, `ambiental`, `iind`, `ibio`: `2026`
- `ingenieria/ielc`: `2026` (diferencial), `2026-precalculo`
- `ingenieria/iele`: `2026` (diferencial), `2026-precalculo`, `2026-doble` (doble titulación IELE + IELC)
- `ingenieria/imec`: `2026-precalculo`, `2026-diferencial`

Las carreras fuera de Ingeniería todavía no se han verificado contra el pensum oficial.

Fuente de verdad: `data/faculties/index.json` (esta lista puede quedar desactualizada; ese archivo nunca miente).

## Estructura técnica clave

- Enrutamiento: `app/[faculty]/[career]/[view]/page.tsx`
- Catálogo y resolución de vistas: `lib/careerCatalogResolver.ts`, `lib/viewRegistry.ts`
- Carga de cursos: `lib/curriculum.ts`
- Carga de homologaciones: `lib/homologations.ts`
- Configuración curricular: `lib/curriculumConfig.ts`
- Prerrequisitos oficiales de Registro (con alternativas `O`): `lib/officialPrerequisites.ts` +
  `data/referencias/prerrequisitos-oficiales.json`
- Avance por área de la tarjeta de progreso: `lib/areaProgress.ts`
- Equivalencias de códigos de la reforma 2026-20 (detalle, búsqueda y reglas oficiales):
  `lib/courseEquivalences.ts` + `data/referencias/equivalencias.json`
- Qué cursos sirven en cada casilla de electiva: `lib/electiveSlotRules.ts` +
  `data/referencias/reglas-electivas.json`
- UI principal: `components/PensumShell.tsx`, `components/CourseMap.tsx`

## Desarrollo

```bash
npm install
npm run dev
```

## Verificación rápida

```bash
npm run lint
npm run build
npm run test:run
```

`npm run lint` corre en CI en cada push/PR a `main` (`.github/workflows/test.yml`), junto con los tests.

## Actualizar electivas científicas desde Uniandes

```bash
npm run update:electivas
```

Este comando descarga y procesa la página oficial de electivas reguladas y actualiza:

- `data/faculties/ingenieria/isis/electives-science-isis.json`
- `data/faculties/ingenieria/isis/electives-engineering-isis.json`

### Cómo se implementó

1. Se agregó el script `Scripts/update-electivas-reguladas.mjs`.
2. El script descarga la fuente oficial: `https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas`.
3. Identifica cada bloque por semestre usando encabezados `Cursos electivos ...`.
4. Convierte formato Uniandes a formato app:
  - `YYYY-10` -> `YYYY-1`
  - `YYYY-20` -> `YYYY-2`
5. Extrae cursos de dos maneras:
  - Formato moderno: tablas de `Electiva Científica` y `Electivas de Otra Ingeniería`.
  - Formato legado: extracción por patrón de texto cuando no hay tabla estructurada.
6. Normaliza códigos a `ABCD-1234`, elimina duplicados y guarda JSON ordenado de semestre más reciente a más antiguo.

### Verificación rápida

Después de ejecutar el comando, valida en consola la lista de semestres detectados y revisa el archivo generado:

```bash
npm run update:electivas
```

Salida esperada (ejemplo): semestres desde `2025-2` hasta `2013-2`.

### ¿Esto se actualiza solo?

- Localmente: no, solo se actualiza cuando ejecutas `npm run update:electivas`.
- En GitHub: sí, si está activo el workflow `.github/workflows/update-electivas.yml`.

El workflow quedó configurado para:

1. Ejecutarse diariamente.
2. Permitir ejecución manual desde Actions (`workflow_dispatch`).
3. Actualizar el JSON y hacer commit automático solo si detecta cambios.

## Editar pensums desde la página

- **Edición personal**: el botón "Editar pensum" del mapa permite cambiar código, nombre, créditos, semestre, área,
  prerrequisitos y correquisitos de un curso, y agregar o eliminar cursos. Los cambios no tocan el JSON oficial:
  se guardan como una capa de cambios en `localStorage` (`prereq-radar-edits-{storageKey}`), viajan en el enlace
  de compartir y se aplican en `components/CourseMapContainer.tsx` antes de construir el grafo.
  Lógica pura y validación (ciclos, referencias inexistentes): `lib/curriculumEdits.ts`.
- **Propuestas al pensum oficial**: "Proponer a todos" abre un issue de GitHub prellenado
  (`.github/ISSUE_TEMPLATE/propuesta-pensum.yml`). El workflow `.github/workflows/pensum-proposal.yml` corre
  `Scripts/apply-pensum-proposal.ts`, valida con `npm run test:run` y abre un PR (`propuesta/issue-N`) para revisión.
  Requiere en el repo: la etiqueta `propuesta-pensum` y, en *Settings → Actions → General*, permitir que GitHub
  Actions cree pull requests.

## Agregar o editar una carrera

- Guía operativa: `AGREGAR_CARRERA.md`

## Documentos útiles

- Inicio rápido: `QUICK_START.md`
- Estructura actual: `Estructura_11_07_2026.md`
- Detalle del scraper de electivas: `GUIA_SUCCION_ELECTIVAS_REGULADAS.md`
