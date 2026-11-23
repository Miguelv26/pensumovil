# Arquitectura actual de PensuMovil

> Documento de referencia para entender el estado actual del proyecto, cómo está organizado, y por qué cada pieza existe donde está.
> Última actualización: refleja el estado tras la refactorización de `CourseMap`, la eliminación de `dataRegistry.ts`, la configuración de ESLint, y la ampliación de tests (dominio, `CourseMap`, modales de homologación/optativos, validación de todo dataset registrado).

---

## Índice

1. [Visión general](#1-visión-general)
2. [Estructura de directorios](#2-estructura-de-directorios)
3. [Flujo de datos — cómo llega un pensum a pantalla](#3-flujo-de-datos)
4. [Capa de datos (`data/` + `lib/`)](#4-capa-de-datos)
5. [Capa de componentes](#5-capa-de-componentes)
6. [Sistema de reglas curriculares](#6-sistema-de-reglas-curriculares)
7. [Sistema de homologaciones](#7-sistema-de-homologaciones)
8. [Sistema de electivas](#8-sistema-de-electivas)
9. [Persistencia y estado local](#9-persistencia-y-estado-local)
10. [Tests](#10-tests)
11. [Agregar una carrera nueva](#11-agregar-una-carrera-nueva)
12. [Deuda técnica conocida](#12-deuda-técnica-conocida)

---

## 1. Visión general

PensuMovil es una aplicación Next.js que permite a estudiantes de la Universidad de los Andes visualizar y planificar su pensum académico. Hoy soporta 43 carreras (77 vistas de pensum) en 11 facultades. Las 9 de Ingeniería — **ISIS** (Sistemas), **IQUI** (Química), **Civil**, **Ambiental**, **IIND** (Industrial), **IBIO** (Biomédica), **IELC** (Electrónica), **IELE** (Eléctrica) e **IMEC** (Mecánica). Las otras 34 (Administración, Economía, Ciencias, Medicina, Arquitectura y Diseño, Artes y Humanidades, Interdisciplinares, Derecho, Ciencias Sociales y Educación) todavía no se han verificado contra el pensum oficial. Ver `data/faculties/index.json` para la lista siempre actualizada.

**Principio de diseño central:** `data/faculties/index.json` es la única fuente de verdad sobre qué carreras, versiones y archivos existen. Todos los demás sistemas derivan de ahí — no hay listas hardcodeadas en TypeScript.

---

## 2. Estructura de directorios

```
pensumovil/
├── app/                              # Rutas Next.js (App Router)
│   ├── [faculty]/[career]/[view]/    # Ruta canónica de cada pensum
│   ├── [faculty]/[career]/           # Página de selección de vista
│   ├── antiguo/ nuevo/               # Redirecciones legacy → ruta canónica
│   └── pensumovil/                   # Prefijo legacy → redirecciones
│
├── components/
│   ├── CourseMap.tsx                 # Orquestador principal del mapa de cursos
│   ├── CourseMap.test.tsx            # Smoke test: monta, renderiza, marca completado
│   ├── SemesterColumn.tsx            # Columna de semestre (drag & drop)
│   ├── CourseMapContainer.tsx        # Construye indexes, envuelve CourseMap
│   ├── PensumShell.tsx               # Alterna modo coursemap / homologaciones
│   ├── CourseNode.tsx                # Tarjeta individual de materia
│   ├── ThemeToggle.tsx               # Botón de tema claro/oscuro
│   ├── OptionalCourseModal.tsx       # Elegir cómo contar un curso optativo/adicional (+ .test.tsx)
│   ├── ReverseHomologationModal.tsx  # Elegir con qué curso antiguo se homologa uno nuevo (+ .test.tsx)
│   ├── HomologationModal.tsx         # Selección simple de homologación (sin wildcard rules)
│   ├── HomologationsCoursesModal.tsx # Lista de cursos homologables
│   ├── HomologationsViewer.tsx       # Vista comparativa antiguo/nuevo
│   ├── ElectivasInfoModal.tsx        # Contenido informativo de electivas por ruleset
│   ├── course-map/                   # Subcomponentes extraídos de CourseMap
│   │   ├── CourseDetailPanel.tsx     # Detalle de materia (pestaña Detalle del panel lateral + hoja en celular)
│   │   ├── CourseMapToolbar.tsx      # Barra superior de una fila, selector de versión, filtro de áreas, menú Más
│   │   ├── SidePanel.tsx             # Panel lateral con pestañas Progreso/Detalle/Historial (≥1024 px) y su hoja (<1024 px)
│   │   ├── ProgressPanel.tsx         # Pestaña Progreso: avance total, requisitos de grado, avance por área
│   │   ├── HistoryPanel.tsx          # Pestaña Historial: movimientos de cursos entre semestres
│   │   ├── SemesterMenu.tsx          # Menú ⋮ de cada semestre (intersemestral, mover, eliminar)
│   │   ├── ElectiveSelectorPanel.tsx # Selector de electivas (science/engineering)
│   │   ├── SemesterColumnsGrid.tsx   # DndContext + grid de columnas + DragOverlay
│   │   ├── PlanPrintView.tsx         # Vista de solo lectura para exportar/imprimir el plan (window.print())
│   │   ├── AreaProgressSection.tsx   # "Avance por área" en la tarjeta de progreso
│   │   ├── OfficialPrerequisiteRule.tsx # Regla oficial de prerrequisitos en el detalle del curso
│   │   ├── CourseEquivalencesInfo.tsx # Códigos anteriores/nuevos del curso (reforma 2026-20)
│   │   └── ElectiveSlotRuleInfo.tsx  # Qué cursos sirven en una casilla de electiva
│
├── data/
│   ├── faculties/
│   │   ├── index.json                # ← FUENTE DE VERDAD del catálogo
│   │   ├── ingenieria/
│   │   │   ├── isis/                 # JSON de cursos, homologaciones, electivas ISIS
│   │   │   ├── iqui/                 # JSON de cursos IQUI (5 vistas: 2021 a 2026)
│   │   │   └── civil/, ambiental/, iind/, ibio/, ielc/, iele/, imec/
│   │   │                             # JSON de cursos (una vista 2026 cada una, imec tiene 2)
│   │   └── administracion/, economia/, ciencias/, medicina/, arqdis/, artehum/,
│   │       interdisciplinar/, derecho/, ciencias-sociales/, educacion/
│   │                                 # {facultad}/{carrera}/courses-{carrera}-{vista}.json
│   └── referencias/
│       ├── prerrequisitos-oficiales.json  # Reglas oficiales de prerrequisitos (Y/O), ver sección 6.4
│       ├── equivalencias.json        # Código anterior -> código nuevo de la reforma 2026-20, ver sección 6.5
│       └── reglas-electivas.json     # Qué cursos caben en cada casilla de electiva, por carrera, ver sección 6.6
│
└── lib/
    ├── catalog.ts                    # Funciones tipadas sobre index.json
    ├── careerCatalogResolver.ts      # Carga dinámica de datasets + resolvers
    ├── curriculum.ts                 # Punto de entrada para cargar datasets de cursos
    ├── homologations.ts              # Carga y lógica de homologaciones
    ├── scienceElectives.ts           # Carga de electivas científicas
    ├── engineeringElectives.ts       # Carga de electivas de ingeniería
    ├── datasetValidation.ts          # Valida forma de catálogo, cursos, homologaciones, electivas
    ├── electivesInfoRegistry.ts      # Contenido informativo (Formación Ética, Prueba de Logro) por ruleset
    ├── courseAccents.ts              # Colores y accents por área curricular
    ├── curriculumConfig.ts           # Configuración del pensum (créditos, políticas)
    ├── careerRulesetConfigRegistry.ts # Políticas declarativas por ruleset
    ├── viewRegistry.ts               # Resuelve views del catálogo a tipos tipados
    ├── graph.ts                      # Cálculo de prerrequisitos y estado de cursos
    ├── officialPrerequisites.ts      # Reglas oficiales de prerrequisitos: parser Y/O y evaluación (ruta alternativa de desbloqueo)
    ├── areaProgress.ts               # Créditos aprobados vs. créditos del plan por área (categoría) del pensum
    ├── courseEquivalences.ts         # Equivalencias de códigos de la reforma 2026-20
    ├── electiveSlotRules.ts          # Reglas de qué cursos sirven en cada casilla de electiva
    ├── useCourseLayout.ts            # Hook: layout de semestres, drag & drop, historial
    ├── storage.ts                    # Persistencia en localStorage
    ├── planShare.ts                  # Codifica/decodifica el plan (localStorage + layout) en un hash de URL compartible (usa `lz-string`)
    ├── curriculumEdits.ts            # Ediciones personales del pensum como patch sobre el oficial (aplicar, diff, validar, sanitizar)
    ├── curriculumEditsContext.tsx    # Contexto del modo "Editar pensum" (lo provee CourseMapContainer)
    ├── pensumProposal.ts             # Arma/lee el issue de GitHub para proponer cambios al pensum oficial
    ├── themeContext.tsx              # Contexto de tema claro/oscuro
    ├── types.ts                      # Tipos compartidos del dominio
    ├── hooks/
    │   ├── useHomologationSync.ts    # Sincroniza homologaciones entre pensums
    │   ├── useCurriculumEdits.ts     # Estado + persistencia de las ediciones personales del pensum
    │   ├── useAreaFilter.ts          # Filtro de áreas curriculares del mapa
    │   ├── useCourseDragAndDrop.ts   # Valida orden de prerrequisitos al arrastrar
    │   ├── useCourseMapModals.ts     # Estado de los modales de CourseMap
    │   └── useCourseNodeRenderer.tsx # Renderiza tarjetas de curso (agrupadas CLE, pareadas electiva-prof)
    ├── services/
    │   ├── homologationService.ts    # Merge y construcción de mapas de homologación
    │   └── optionalCoursesService.ts # Lógica de cursos optativos
    └── __tests__/                    # Tests de Vitest
```

---

## 3. Flujo de datos

Desde que el usuario navega a `/ingenieria/isis/2025` hasta que aparece el mapa:

```
URL: /ingenieria/isis/2025
         │
         ▼
app/[faculty]/[career]/[view]/page.tsx
  ├── getAllViewRoutes()          → genera rutas estáticas desde index.json
  ├── resolveView('isis','2025') → viewRegistry.ts → catalog.ts → index.json
  ├── getCoursesDataset(...)     → curriculum.ts → careerCatalogResolver.ts
  │                                → require('../data/faculties/ingenieria/isis/courses-isis-2025.json')
  ├── getScienceElectivesDataset → scienceElectives.ts → resolveElectivesFiles()
  │                                → index.json["electivesFiles"]["science"]
  ├── getHomologationsDataset    → homologations.ts → loadHomologationsDatasetDynamic()
  └── createCurriculumConfig()   → curriculumConfig.ts + careerRulesetConfigRegistry.ts
         │
         ▼
PensumShell.tsx  (alterna modo: coursemap | homologations)
         │
         ▼
CourseMapContainer.tsx  (buildIndexes desde dataset.courses)
         │
         ▼
CourseMap.tsx  (orquestador: estado + handlers + layout)
  ├── useHomologationSync()      → sincroniza homologaciones entre pensums
  ├── useCourseLayout()          → layout de semestres, drag & drop, historial
  ├── useCourseMapModals()       → estado de los modales (homologación, curso optativo, etc.)
  ├── useCourseDragAndDrop()     → valida orden de prerrequisitos al arrastrar
  ├── useAreaFilter()            → filtro de áreas curriculares
  ├── useCourseNodeRenderer()    → arma cada tarjeta de curso (agrupadas CLE, pareadas electiva-prof)
  ├── <CourseMapToolbar />       → barra superior: volver, carrera y versión, buscador, resumen del progreso, herramientas
  ├── <CurriculumEditsBanner />  → franja del modo "Editar pensum"
  ├── <SemesterColumnsGrid />    → DndContext + columnas droppables (ancho flexible) + DragOverlay  (≥ sm)
  │   └── <SemesterColumn />     → columna droppable con SortableContext y menú ⋮
  │       └── <CourseNode />     → tarjeta compacta de materia (clic = marcar; (i) = detalle)
  ├── <MobileSemesterList />     → lista por semestre con barra de saltos S1…Sn  (< sm)
  ├── <SidePanel />              → panel lateral con pestañas Progreso / Detalle / Historial  (≥ lg)
  ├── <SidePanelSheet />         → Progreso / Historial como hoja  (< lg)
  └── <CourseDetailMobilePanel /> → detalle como hoja inferior  (< lg)

La página ocupa exactamente el alto de la pantalla: la barra arriba y, debajo, el mapa (con su
propio scroll) junto al panel lateral. El detalle de un curso abierto manda sobre la pestaña del
panel (`effectivePanelTab` en `CourseMap.tsx`); abrir un detalle muestra el panel aunque estuviera
cerrado, y cerrarlo vuelve a Progreso. Si el panel quedó abierto o cerrado se guarda en
`localStorage` (`prereq-radar-side-panel-open`).
```

---

## 4. Capa de datos

### 4.1 `data/faculties/index.json` — la fuente de verdad

Contiene la estructura completa del catálogo:

```json
{
  "faculties": [
    {
      "id": "ingenieria",
      "careers": [
        {
          "id": "isis",
          "electivesFiles": {
            "science": "electives-science-isis.json",
            "engineering": "electives-engineering-isis.json"
          },
          "views": [
            {
              "id": "2025",
              "kind": "coursemap",
              "file": "courses-isis-2025.json",
              "ruleset": "isis-2025",
              ...
            },
            {
              "id": "homologaciones",
              "kind": "homologations",
              "file": "homologations-isis.json"
            }
          ]
        }
      ]
    }
  ],
  "rulesets": { ... }
}
```

**Campos de una view de tipo `coursemap`:**

| Campo | Obligatorio | Descripción |
|---|---|---|
| `id` | ✓ | Identificador único de la vista (forma la URL) |
| `kind` | ✓ | `"coursemap"` o `"homologations"` |
| `file` | ✓ | Nombre del archivo JSON en la carpeta de la carrera |
| `ruleset` | ✓ | ID del ruleset en `rulesets` del mismo JSON |
| `label` | — | Texto legible que aparece en la UI (ej. `"Pensum DISC Nuevo (2025-2 en adelante)"`) |
| `helpPanelId` | — | ID del panel de ayuda (o `null`) |
| `counterpartViewId` | — | Vista contraparte para homologaciones |
| `homologationsViewId` | — | Vista de homologaciones asociada |
| `referenceCurriculumViewId` | — | Vista de referencia curricular |
| `isReferenceCurriculum` | — | Si es la vista de referencia principal |

**Campos de `career`:**

| Campo | Obligatorio | Descripción |
|---|---|---|
| `electivesFiles.science` | — | Nombre del JSON de electivas científicas |
| `electivesFiles.engineering` | — | Nombre del JSON de electivas de ingeniería |

### 4.2 Carga dinámica — `careerCatalogResolver.ts`

Todas las cargas de JSON usan `require()` en tiempo de build. Next.js resuelve estos `require()` estáticos durante el build de producción (`next build`) incluyendo los JSON en el bundle del servidor.

Funciones principales:

```typescript
// Cursos
loadCoursesDatasetDynamic(faculty, career, filename)

// Homologaciones
loadHomologationsDatasetDynamic(faculty, career, filename)

// Electivas (science o engineering según filename)
loadElectivesDatasetDynamic(faculty, career, filename)

// Resolver archivos de electivas desde index.json
resolveElectivesFiles(faculty, career) → { science: string, engineering: string } | null

// Para tests: iterar todos los datasets de cursos activos
loadAllCoursesFromCatalog() → Record<"faculty/career/file", dataset>
```

---

## 5. Capa de componentes

### 5.1 Jerarquía y responsabilidades

```
PensumShell          → decide modo (coursemap / homologations)
└── CourseMapContainer → construye buildIndexes, pasa props
    └── CourseMap    → estado + handlers + composición
        ├── CourseMapToolbar    → UI de acciones (stateless)
        ├── SemesterColumnsGrid → DndContext + columnas droppables × N
        │   └── SemesterColumn × N → columna droppable
        │       └── CourseNode × N → tarjeta de materia
        ├── CourseDetailMobilePanel  → detalle < lg
        └── CourseDetailDesktopPanel → detalle ≥ lg
            └── ElectiveSelectorPanel × 0-2
```

### 5.2 Contrato de `CourseMap.tsx`

`CourseMap` es el único componente con estado complejo. Sus responsabilidades son:

- Inicializar y sincronizar estado desde `localStorage`
- Calcular todos los `useMemo` derivados (statuses, créditos, accents, candidatos de homologación)
- Definir todos los handlers de usuario
- Construir `detailPanelProps` y `toolbarProps` y pasarlos a los subcomponentes

**No tiene lógica de renderizado compleja** — eso vive en los subcomponentes.

### 5.3 `CourseMapToolbar`

Barra superior. En escritorio es una sola fila; en celular, un encabezado compacto con chips. Sus
props se agrupan en:

- Pensum: `careerLabel`, `viewLabel`, `viewOptions` (selector de versión con enlaces normales, para
  no depender del router de Next)
- Layout: `onFormat`, `onResetLayout`
- Drag: `isDragEnabled`, `onToggleDrag`
- Undo: `canUndo`, `onUndoLastMove`, `canRedo`, `onRedoLastMove`
- Historial: `onOpenHistory` (abre la pestaña Historial del panel o la hoja)
- Áreas: `areaKeys`, `selectedAreas`, `onToggleArea`, … (franja de filtro bajo la barra)
- Exportar / compartir: `onExportPdf`, `onGenerateShareLink`
- Progreso: `progressPercent`, `completedCredits`, `totalCredits`, `requirementsSummary`,
  `onOpenProgress` (el detalle vive en `ProgressPanel`)
- Panel lateral: `isSidePanelOpen`, `onToggleSidePanel`

Las etiquetas de algunos botones se ocultan en pantallas angostas (queda el ícono y un texto para
lectores de pantalla); los nombres accesibles que usan las pruebas ("Exportar PDF", "Compartir",
"Más") no cambian.

### 5.4 `ElectiveSelectorPanel`

Maneja su propio estado de búsqueda (`useState` interno). Recibe `kind: 'science' | 'engineering'` para parametrizar el título y el texto vacío. Las instancias de science y engineering son independientes (queries de búsqueda separadas).

### 5.5 `CourseDetailPanel`

Exporta **dos componentes nombrados**, no uno con `variant`:

- `CourseDetailMobilePanel` — hoja inferior, visible `< lg`
- `CourseDetailDesktopPanel` — con `embedded`, dentro de la pestaña Detalle del panel lateral (`≥ lg`)

Se usa un objeto `detailPanelProps: CourseDetailPanelProps` en `CourseMap` para construir las props una sola vez y hacer spread en ambos.

### 5.6 `useHomologationSync`

Hook que encapsula el patrón repetido de sincronización de homologaciones entre el pensum actual y su contraparte. API:

```typescript
const { homologations, loadHomologations, applyHomologation, removeHomologationSync, clearHomologations }
  = useHomologationSync({ storageKey, otherVersionKey })
```

---

## 6. Sistema de reglas curriculares

### 6.1 `curriculumConfig.ts`

Produce un objeto `CurriculumConfig` que centraliza todas las políticas de un pensum:

- Tope de créditos (`creditCapPolicy`)
- Identificación de CBUs
- Identificación de cursos optativos
- Comportamiento de homologación inversa
- `viewId`, `storageKey`, `ruleset`, `faculty`, `career`

La función `createCurriculumConfig()` recibe un objeto con estos campos y construye la config consultando `careerRulesetConfigRegistry`.

### 6.2 `careerRulesetConfigRegistry.ts`

Registro declarativo de políticas por ruleset. Agregar un nuevo ruleset aquí (junto con su entrada en `index.json`) es suficiente para que la app lo soporte.

Las carreras fuera de Ingeniería comparten la misma configuración a través del helper `standardCareerRuleset(totalCredits, creditCapPolicy?)`: tope normativo 16/18/18 y códigos de marcador unificados, cambiando solo el total de créditos. Medicina le pasa un tope propio de 27 créditos porque su plan oficial sugiere semestres más cargados.

### 6.3 `generaleducationrequirements.ts`

Define y valida los 6 requisitos de educación general verificables automáticamente contra el
pensum (`courses[]`). Formación Ética y Prueba de Logro de Español **no están aquí** — no son
cursos de malla, se cumplen con cualquier curso de la oferta semestral marcado como tal (o son un
trámite), y por lo tanto no son verificables contra el pensum estático; su contenido informativo
vive en `electivesInfoRegistry.ts`:

1. CBU (Ciclo Básico Uniandino)
2. Español (Escritura / Pensar-Comunicar-Colaborar)
3. Constitución y Democracia (exento solo Derecho)
4. Idioma extranjero: lectura en inglés
5. Idioma extranjero: dominio de una lengua extranjera
6. CLE (Cursos de Libre Elección), mínimo 6 créditos

El test `generaleducationcompliance.test.ts` valida automáticamente todos los datasets activos contra estos requisitos usando `loadAllCoursesFromCatalog()`. El ruleset de cada dataset lo lee de `data/faculties/index.json`, así que no hay una lista manual que mantener. Los datasets con incumplimientos conocidos y documentados (IQUI 2025 precálculo y las 18 vistas de Música) están en `KNOWN_PENDING_MIGRATION` / `KNOWN_PENDING_MIGRATION_PREFIXES`.

### 6.4 Prerrequisitos oficiales (`officialPrerequisites.ts`)

`data/referencias/prerrequisitos-oficiales.json` trae la regla oficial de prerrequisitos de Registro
de 517 cursos, como texto con `Y`, `O`, paréntesis y `*` (correquisito permitido), por ejemplo
`(MATE 1203 O MATE 1204) Y FISI 1518 Y (LENG 1156 O ENGL7)`. `lib/officialPrerequisites.ts` la
interpreta y la evalúa:

- **Detalle del curso:** `OfficialPrerequisiteRule.tsx` muestra la regla y marca lo que ya cumple
  el estudiante; los cursos que no están en el pensum salen punteados.
- **Desbloqueo:** la regla es una **ruta alternativa**, no reemplaza la lista `prereq` del pensum.
  Un curso queda disponible si se cumple su lista **o** su regla oficial (`calculateCourseStatuses`
  en `lib/graph.ts`). Nunca vuelve nada más estricto, y arregla bloqueos falsos cuando el
  estudiante aprobó otra opción de un grupo `O`.
- Al evaluar: un curso con `*` cuenta si ya está aprobado o si se puede inscribir ahora; las
  secciones complementarias (`MATE-1207C*`) se dan por cumplidas; los exámenes de inglés (`ENGL`,
  `RLEC`, `INLE`, `INGL`, `RLEN`) se cumplen con la casilla `idioma-lectura-ingles` y `RDOM`
  con `idioma-dominio`; los demás exámenes y cursos fuera del pensum no se cumplen desde el mapa.

No se usa la regla oficial en lugar de la lista del pensum porque muchas reglas piden códigos
viejos, cursos de otros programas o exámenes que no se pueden marcar en el mapa; aplicarlas de forma
estricta bloquearía cursos que el estudiante sí puede inscribir. Límites: arrastrar cursos y el
reordenamiento automático usan solo la lista del pensum, y la regla oficial también aplica a cursos
cuyos prerrequisitos el estudiante editó con **Editar pensum**.

### 6.5 Equivalencias de la reforma (`courseEquivalences.ts`)

`data/referencias/equivalencias.json` lista cursos que se aprobaron con un código anterior y cuentan
como un curso del pensum 2026-20 (`DERE-1300 → CCDE-1101`, `FISI-1018 → FISI-1518`, los DERE → DCHO
de Derecho…). Cada regla tiene `modo`: `cualquiera` (cualquier código viejo sirve, y al revés) o
`todos` (Escritura 1 + 2 → Pensar, Comunicar y Colaborar). Las marcadas `porConfirmar` (equivalencia
por nombre y tema) se muestran con una etiqueta, pero no se usan para desbloquear cursos.

Se usan en tres lugares: el detalle del curso (`CourseEquivalencesInfo.tsx`: "Si viste DERE-1300,
cuenta como este curso" o "Ahora este curso es CCDE-1101"), la búsqueda (un código anterior encuentra
el curso, `aliases` en `lib/courseSearch.ts`) y las reglas oficiales de prerrequisitos (un código
viejo de la regla cuenta si se aprobó su equivalente confirmado).

### 6.6 Casillas de electiva (`electiveSlotRules.ts`)

`data/referencias/reglas-electivas.json` dice, por carrera (`"{facultad}/{carrera}"`), qué cursos
caben en cada casilla de electiva: una lista, prefijos de código y/o un nivel mínimo, con los créditos
de la bolsa. Hoy cubre ISIS, IIND, Administración, Derecho, Civil y Mecánica; las reglas `porConfirmar`
se dedujeron de la descripción del plan. Toda casilla `CLE-n` de cualquier carrera muestra además la
regla general de libre elección. Es informativo: el detalle del curso lo muestra en "Qué cursos sirven
aquí" (`ElectiveSlotRuleInfo.tsx`), salvo en las casillas que ya tienen selector de electivas (ISIS).
Para agregar una carrera, añade su entrada con los códigos de casilla de su pensum: el test
`electiveSlotRules.test.ts` verifica que existan.

---

## 7. Sistema de homologaciones

Las homologaciones permiten marcar una materia del pensum antiguo como equivalente a una del nuevo.

### Flujo técnico

1. El usuario selecciona una materia y elige una homologación
2. `useHomologationSync.applyHomologation()` llama `addHomologation(newCode, oldCode)` en **ambos** storageKeys (pensum actual y contraparte)
3. Luego hace merge de ambos mapas con `mergeHomologationMappings()` para manejar el caso de que el usuario cambie de vista
4. El estado resultante se persiste en `localStorage` y se refleja en la UI

### Archivos clave

| Archivo | Rol |
|---|---|
| `lib/hooks/useHomologationSync.ts` | Estado + operaciones (add/remove/clear) |
| `lib/services/homologationService.ts` | `mergeHomologationMappings`, `buildInverseHomologationMap` |
| `lib/homologations.ts` | Carga del dataset `homologations-*.json` |
| `lib/storage.ts` | Persistencia: `getHomologations`, `addHomologation`, etc. |

---

## 8. Sistema de electivas

### Electivas científicas y de ingeniería (ISIS)

Se muestran cuando el curso seleccionado es una electiva de ese tipo (detectado por `isScientificElectiveCode` / `isEngineeringElectiveCode`).

El archivo de datos se declara en `index.json` bajo `career.electivesFiles`:

```json
"electivesFiles": {
  "science": "electives-science-isis.json",
  "engineering": "electives-engineering-isis.json"
}
```

La carga usa `resolveElectivesFiles(faculty, career)` → `loadElectivesDatasetDynamic()`.

**Para una carrera sin electivas reguladas:** simplemente no incluir `electivesFiles` en su entrada de `index.json`. `resolveElectivesFiles()` devolverá `null` y el panel no aparecerá.

---

## 9. Persistencia y estado local

Todo el estado de usuario vive en `localStorage`. Las claves siguen el patrón `{faculty}-{career}-{view}`.

Funciones principales en `lib/storage.ts`:

| Función | Descripción |
|---|---|
| `getCompletedCourses(key)` | Set de códigos completados |
| `saveCompletedCourses(set, key)` | Persiste completados |
| `getHomologations(key)` | Map<newCode, oldCode> |
| `addHomologation(new, old, key)` | Añade una homologación |
| `removeHomologation(newCode, key)` | Elimina una homologación |
| `getOptionalChoices(key)` | Elecciones de cursos optativos |
| `getExtraCreditApproval(key)` | Boolean de extracreditación |

---

## 10. Tests

La mayoría de los tests viven en `lib/__tests__/` y corren con Vitest; `CourseMap.test.tsx` está co-ubicado junto al componente en `components/`.

| Archivo | Qué cubre |
|---|---|
| `catalogValidation.test.ts` | Valida estructura del catálogo (`data/faculties/index.json`) |
| `allRegisteredDatasets.test.ts` | Carga y valida CADA dataset real registrado en el catálogo (cursos, homologaciones, electivas) — una prueba por archivo |
| `generaleducationcompliance.test.ts` | Los 6 requisitos de grado verificables contra el pensum, en todos los datasets activos (ruleset leído de `index.json`) |
| `curriculumConfig.test.ts` | Lógica de `createCurriculumConfig` |
| `careerCatalogResolver.test.ts` | Resolución de vistas/rulesets/homologaciones desde el catálogo |
| `careerRulesetConfigRegistry.test.ts` | Registro de políticas por ruleset + consistencia con el catálogo real |
| `homologations.test.ts` | Carga de homologaciones y cálculo de créditos homologados |
| `homologationService.test.ts` | `mergeHomologationMappings`, `buildInverseHomologationMap`, etc. |
| `graph.test.ts` | `buildSubgraph` (prerrequisitos/dependientes, profundidad, ciclos) |
| `courseEquivalences.test.ts` | Equivalencias: datos válidos, ambos sentidos, modos "todos"/"cualquiera", que las por confirmar no desbloqueen, uso en reglas oficiales y búsqueda por código anterior |
| `electiveSlotRules.test.ts` | Que cada regla de electiva apunte a casillas reales de su carrera, la regla genérica de CLE y el texto de lo que acepta |
| `areaProgress.test.ts` | Avance por área: suma por categoría, cursos adicionales, optativos que reemplazan una casilla y tope por área |
| `officialPrerequisites.test.ts` | Parser de las reglas oficiales (Y/O, paréntesis, `*`, exámenes), que todas las reglas del archivo se interpreten, y que la regla oficial desbloquee alternativas sin volver nada más estricto |
| `catalog.test.ts` | `getFaculties`, `getCareer`, rutas estáticas |
| `electives.test.ts` | Carga y resolución de electivas científicas/de ingeniería |
| `optionalCoursesService.test.ts` | Servicio de cursos optativos |
| `storage.test.ts` | Persistencia en localStorage |
| `useCourseLayout.test.tsx` | Hook de layout de semestres |
| `useCourseLayoutHistory.test.tsx` | Historial de movimientos y undo |
| `planShare.test.ts` | Codificar/decodificar el payload compartido, aplicarlo a `localStorage`, y parsear (incluyendo casos inválidos/corruptos) el hash `#plan=...` |
| `CourseMap.test.tsx` (en `components/`) | Smoke test: monta, renderiza cursos por semestre, marca completado al hacer clic |
| `OptionalCourseModal.test.tsx` (en `components/`) | Elección de electiva científica/de ingeniería/CLE para cursos optativos |
| `ReverseHomologationModal.test.tsx` (en `components/`) | Selección de curso antiguo a homologar, incluyendo las wildcard rules |

**Cobertura actual:** `lib/` está bien cubierta (incluyendo lógica de dominio como homologaciones y el grafo de prerrequisitos). `CourseMap` y los dos modales de homologación/optativos ya tienen tests, pero los componentes extraídos (`CourseDetailPanel`, `CourseMapToolbar`, `ElectiveSelectorPanel`, `SemesterColumn`, `SemesterColumnsGrid`) y los modales restantes (`HomologationModal`, `ElectivasInfoModal`, `HomologationsCoursesModal`, `HomologationsViewer`) siguen sin tests propios, al igual que los hooks `useHomologationSync`, `useCourseDragAndDrop`, `useCourseMapModals`, `useCourseNodeRenderer` y `useAreaFilter`.

**Linting:** `eslint.config.mjs` (flat config, `eslint-config-next`) corre vía `npm run lint`, y ese comando corre en CI en cada push/PR (`.github/workflows/test.yml`).

---

## 11. Agregar una carrera nueva

> **Guía completa y actualizada: [`AGREGAR_CARRERA.md`](./AGREGAR_CARRERA.md).** Lo de abajo es
> solo un resumen de alto nivel — mantener el procedimiento detallado en un único lugar evita que
> este documento y esa guía se desincronicen entre sí (ya pasó una vez).

En resumen: crear los JSON de datos en `data/faculties/{faculty}/{career}/`, registrar la
carrera/vistas en `data/faculties/index.json` (incluyendo `electivesFiles` si aplica), registrar
su ruleset tanto en `index.json["rulesets"]` como en `lib/careerRulesetConfigRegistry.ts`, y
registrar sus requisitos de educación general en `lib/generaleducationrequirements.ts`
(`CAREER_GENERAL_EDUCATION_COMPLIANCE`). El test de cumplimiento toma el ruleset de cada dataset
directamente de `index.json`. No hay que editar ningún archivo de infraestructura — la
carga es completamente dinámica desde `index.json`.

`npm run test:run` valida los datos nuevos automáticamente: `allRegisteredDatasets.test.ts` carga
y valida cada dataset registrado (cursos, homologaciones, electivas), y
`generaleducationcompliance.test.ts` audita los requisitos de grado. `npm run build` además falla
si el `ruleset` de una vista no está registrado en `careerRulesetConfigRegistry.ts`.

---

## 12. Deuda técnica conocida

`lib/dataRegistry.ts` (registro estático deprecado) y la dependencia sin uso `@xyflow/react` ya
fueron eliminados — si ves referencias a ellos en documentación antigua, están obsoletas.

| Item | Archivo | Descripción |
|---|---|---|
| Strings mágicos legacy | `lib/curriculumConfig.ts` | Fallbacks que inspeccionan `viewId === 'antiguo'` o `storageKey.includes('2025')`. Se mantienen por retrocompatibilidad con localStorage existente de usuarios |
| Tests de componentes/hooks extraídos | `lib/__tests__/`, `components/` | `CourseMap`, `OptionalCourseModal` y `ReverseHomologationModal` ya tienen tests. Siguen sin tests propios: `CourseDetailPanel`, `CourseMapToolbar`, `ElectiveSelectorPanel`, `SemesterColumn`, `SemesterColumnsGrid`, `HomologationModal`, `ElectivasInfoModal`, y los hooks `useHomologationSync`, `useCourseDragAndDrop`, `useCourseMapModals`, `useCourseNodeRenderer`, `useAreaFilter` |
| Datos de carreras sin verificar | `data/faculties/*` (fuera de `ingenieria`) | Las 34 carreras fuera de Ingeniería no se han verificado contra el pensum oficial. Música dibuja su CLE con 0 créditos y la doble titulación IELE + IELC no trae CLE (excepciones documentadas en `generaleducationcompliance.test.ts`) e Instrumento clásico trae un CBU de menos; el tope de Medicina (27) está dimensionado a su plan y falta confirmar el real |
| Scraper de electivas sin alertas | `Scripts/update-electivas-reguladas.mjs` | Sí tiene manejo de errores real (valida `res.ok`, falla si no extrae ninguna sección de electivas), pero si el HTML de origen cambia sutilmente y el scraping "funciona" con datos parciales o vacíos, no hay notificación de fallo en el workflow de GitHub Actions |

### Backlog de producto

| Funcionalidad | Descripción |
|---|---|
| Reglas de grado completas | Inglés, deporte y mínimos por área no se validan en la UI (los datos y tipos ya existen) |