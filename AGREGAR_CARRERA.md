# Cómo Agregar Una Nueva Carrera O Pensum

Esta guía refleja el estado real actual del proyecto.

Objetivo: agregar carreras o pensums nuevos sin romper compatibilidad ni asumir que todo es automático.

## Resumen Realista

Hoy el proyecto mezcla dos capas:
- Capa configurable por datos:
  - [data/faculties/index.json](data/faculties/index.json)
  - datasets JSON en data/faculties/{faculty}/{career}
- Capa con registro manual:
  - [lib/dataRegistry.ts](lib/dataRegistry.ts)

Conclusión práctica: no basta con editar index.json; también hay que registrar imports en dataRegistry.ts.

## Paso 1: Crear Los JSON

Ubica los archivos en:
- data/faculties/{faculty}/{career}/courses-{career}-{version}.json
- data/faculties/{faculty}/{career}/homologations-{career}.json (si vas a usar vista de homologaciones)

### Shape mínimo de cursos

Archivo con forma:
- objeto raíz con campo courses
- courses es arreglo de cursos

Cada curso debe incluir al menos:
- code: string no vacío
- name: string no vacío
- credits: number
- prereq: string[]
- coreq: string[]
- tags: string[]

Campos opcionales usados por funcionalidades actuales:
- semester: number o null
- optionalGroup: string
- isOptional: boolean
- isHomologable: boolean

Validación aplicada en carga:
- Strict (rompe carga): shape mínimo inválido
- Warning (no bloquea): inconsistencias no críticas

Referencia de validación:
- [lib/datasetValidation.ts](lib/datasetValidation.ts)

### Shape mínimo de homologaciones

Archivo con forma:
- newToOld: Record<string, string[]>
- oldToNew: Record<string, string[]>

Opcionales:
- oldCourseNames: Record<string, string>
- newCourseNames: Record<string, string>

Referencia:
- [lib/homologations.ts](lib/homologations.ts)
- [lib/datasetValidation.ts](lib/datasetValidation.ts)

## Paso 2: Registrar Carrera Y Vistas En El Catálogo

Edita [data/faculties/index.json](data/faculties/index.json) y agrega la carrera dentro de su facultad.

Cada vista debe definir:
- id
- label
- kind: coursemap u homologations
- file: nombre del JSON dentro de data/faculties/{faculty}/{career}

Ejemplo mínimo:

{
  "id": "iind",
  "name": "Ingeniería Industrial",
  "views": [
    {
      "id": "nuevo",
      "label": "Pensum Nuevo",
      "kind": "coursemap",
      "file": "courses-iind-2025.json"
    },
    {
      "id": "antiguo",
      "label": "Pensum Antiguo",
      "kind": "coursemap",
      "file": "courses-iind-old.json"
    },
    {
      "id": "homologaciones",
      "label": "Homologaciones",
      "kind": "homologations",
      "file": "homologations-iind.json"
    }
  ]
}

## Paso 3: Registrar Imports En dataRegistry.ts

Edita [lib/dataRegistry.ts](lib/dataRegistry.ts):
1. Importa los JSON nuevos.
2. Agrega sus entradas en coursesFiles y homologationsFiles.

Formato de key obligatorio:
- {faculty}/{career}/{file}

Ejemplo:
- ingenieria/iind/courses-iind-2025.json
- ingenieria/iind/homologations-iind.json

## Paso 4: Verificar Resolución De Rutas Y Vistas

Las rutas canónicas son:
- /{faculty}
- /{faculty}/{career}
- /{faculty}/{career}/{view}

Resolver vistas usa:
- [lib/viewRegistry.ts](lib/viewRegistry.ts)

Compatibilidad legacy (redirect):
- /pensumovil/*

## Paso 5: Probar

Checklist mínima:
1. npm run build
2. Abrir /{faculty}/{career}
3. Entrar a cada view declarada
4. Confirmar que cursos cargan sin error de shape
5. Confirmar homologaciones (si aplica)
6. Confirmar persistencia de progreso tras recarga

## Dependencias Que Debes Conocer Antes De Cambiar IDs

Para mantener comportamiento actual sin tocar lógica extra, se recomienda conservar estos ids de vista:
- nuevo
- antiguo
- homologaciones

Motivo:
- El emparejamiento nuevo-antiguo y parte de la configuración se apoya en esas convenciones en [lib/curriculumConfig.ts](lib/curriculumConfig.ts).
- Si usas otros ids, puede requerirse ajuste adicional de configuración y flujos de homologación.

También existe dependencia de help panels ISIS:
- [components/help/HelpPanelIsis2025.tsx](components/help/HelpPanelIsis2025.tsx)
- [components/help/HelpPanelIsisOld.tsx](components/help/HelpPanelIsisOld.tsx)

Si agregas otra carrera y quieres paneles distintos, debes extender esa parte explícitamente.

## Qué Sí Es Genérico Hoy
- Catálogo de navegación por facultad/carrera/view.
- Carga de datasets por file definido en el catálogo.
- Validación de shape mínimo en runtime.
- Persistencia versionada por storageKey con compatibilidad legacy.

## Qué No Es Totalmente Genérico Todavía
- Registro de JSON sigue siendo manual en dataRegistry.ts.
- Convenciones de ids nuevo/antiguo/homologaciones siguen influyendo en comportamiento.
- Ayudas y algunos textos siguen orientados a ISIS.
