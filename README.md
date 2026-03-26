# PensuMovil

Planificador interactivo de pensums con drag and drop, validación de prerrequisitos/corequisitos, homologaciones y persistencia local.

Estado actual del proyecto: implementación funcional para Ingeniería de Sistemas (ISIS) en Uniandes, con arquitectura preparada para crecer por datos, pero con algunas dependencias explícitas que todavía son específicas de los flujos nuevo/antiguo/homologaciones.

## Estado Actual Del Código

### Arquitectura Real (post-refactor)
- Enrutamiento canónico basado en App Router dinámico:
  - [app/page.tsx](app/page.tsx)
  - [app/[faculty]/page.tsx](app/%5Bfaculty%5D/page.tsx)
  - [app/[faculty]/[career]/page.tsx](app/%5Bfaculty%5D/%5Bcareer%5D/page.tsx)
  - [app/[faculty]/[career]/[view]/page.tsx](app/%5Bfaculty%5D/%5Bcareer%5D/%5Bview%5D/page.tsx)
- Rutas legacy de compatibilidad mantenidas con redirect hacia las canónicas:
  - [app/pensumovil/page.tsx](app/pensumovil/page.tsx)
  - [app/pensumovil/[faculty]/page.tsx](app/pensumovil/%5Bfaculty%5D/page.tsx)
  - [app/pensumovil/[faculty]/[career]/page.tsx](app/pensumovil/%5Bfaculty%5D/%5Bcareer%5D/page.tsx)
  - [app/pensumovil/[faculty]/[career]/[view]/page.tsx](app/pensumovil/%5Bfaculty%5D/%5Bcareer%5D/%5Bview%5D/page.tsx)
- Shell y composición de vistas:
  - [components/PensumShell.tsx](components/PensumShell.tsx)
  - [components/CourseMapContainer.tsx](components/CourseMapContainer.tsx)
  - [components/CourseMap.tsx](components/CourseMap.tsx)

### Resolución De Datos Y Vistas
- Catálogo de facultades/carreras/vistas: [data/faculties/index.json](data/faculties/index.json)
- Resolución de view por metadatos del catálogo: [lib/viewRegistry.ts](lib/viewRegistry.ts)
- Registro estático de datasets JSON importados: [lib/dataRegistry.ts](lib/dataRegistry.ts)
- Carga de cursos y homologaciones:
  - [lib/curriculum.ts](lib/curriculum.ts)
  - [lib/homologations.ts](lib/homologations.ts)
- Validación incremental de datasets (strict + warnings): [lib/datasetValidation.ts](lib/datasetValidation.ts)

### Persistencia
- Estado versionado nuevo por pensum: prereq-radar-state-{storageKey}
- Compatibilidad legacy mantenida (lectura y escritura en paralelo):
  - prereq-radar-completed-courses-{storageKey}
  - prereq-radar-optional-choices-{storageKey}
  - prereq-radar-homologations-{storageKey}
- Implementación: [lib/storage.ts](lib/storage.ts)

## Qué Es Configurable Hoy

### Configurable Sin Tocar Lógica De Negocio
- Estructura de facultades, carreras y vistas en [data/faculties/index.json](data/faculties/index.json)
- Contenido de cursos y homologaciones en JSON dentro de data/faculties
- Archivos de dataset disponibles, vía registro en [lib/dataRegistry.ts](lib/dataRegistry.ts)

### Configuración Explícita De Currículo
- Config por vista/pensum: [lib/curriculumConfig.ts](lib/curriculumConfig.ts)
- Tipo de configuración: [lib/types.ts](lib/types.ts)
- Permite definir:
  - viewId y storageKey
  - isNewCurriculum / isOldCurriculum
  - maxCreditsPerSemester
  - helpPanel
  - counterpartViewId

## Dependencias Reales Que Aún Existen

No se debe asumir que el sistema ya es completamente genérico. Actualmente persisten dependencias funcionales importantes:
- Convenciones de viewId:
  - Se espera nuevo, antiguo y homologaciones en varios flujos.
  - La relación de contraparte nuevo-antiguo se calcula en [lib/curriculumConfig.ts](lib/curriculumConfig.ts).
- Reglas y textos de ayuda específicos de ISIS:
  - helpPanel usa isis-2025 o isis-old en [lib/curriculumConfig.ts](lib/curriculumConfig.ts).
  - Panels concretos en [components/help/HelpPanelIsis2025.tsx](components/help/HelpPanelIsis2025.tsx) y [components/help/HelpPanelIsisOld.tsx](components/help/HelpPanelIsisOld.tsx).
- Registro manual de datasets:
  - Aunque el catálogo es data-driven, los JSON deben importarse y registrarse en [lib/dataRegistry.ts](lib/dataRegistry.ts).
- Límite de créditos con fallback legado:
  - Fallback actual depende del storageKey para conservar comportamiento previo en [lib/curriculumConfig.ts](lib/curriculumConfig.ts).

## Agregar Nuevos Pensums O Carreras

Guía detallada en [AGREGAR_CARRERA.md](AGREGAR_CARRERA.md).

Resumen corto:
1. Crear JSON de cursos y (si aplica) homologaciones en data/faculties/{faculty}/{career}/.
  - En los JSON de cursos, agrega `description` por materia (cada curso) con valor inicial "No information available.".
2. Registrar la carrera y sus vistas en [data/faculties/index.json](data/faculties/index.json).
3. Importar y registrar esos JSON en [lib/dataRegistry.ts](lib/dataRegistry.ts).
4. Verificar que la vista resuelva por [lib/viewRegistry.ts](lib/viewRegistry.ts).
5. Probar rutas canónicas y legacy.

## Rutas De Uso

### Canónicas
- /
- /{faculty}
- /{faculty}/{career}
- /{faculty}/{career}/{view}

### Legacy Compatibles
- /pensumovil
- /pensumovil/{faculty}
- /pensumovil/{faculty}/{career}
- /pensumovil/{faculty}/{career}/{view}
- /nuevo
- /antiguo
- /homologaciones

## Desarrollo

### Instalar
npm install

### Ejecutar en desarrollo
npm run dev

### Build estático
npm run build

Configuración principal de salida estática: [next.config.mjs](next.config.mjs)

## Notas De Alcance
- El proyecto está en transición incremental de arquitectura.
- Se ha reducido duplicación de rutas y de lógica auxiliar, pero CourseMap sigue concentrando parte importante del comportamiento académico para mantener estabilidad.
- La prioridad actual del código es compatibilidad funcional y no ruptura de datos de usuarios existentes.
