# Cómo contribuir a PensuMovil

Hay dos formas de ayudar: corregir un pensum desde la página, sin programar, o tocar el código. Este
documento tiene las dos, y al final la arquitectura del proyecto.

## Corregir un pensum (sin programar)

1. Abre tu carrera en la página. En el menú ⋯ elige **Editar mi pensum** y déjala como debería ser.
2. En la franja de edición pulsa **Proponer a todos**, escribe la fuente (link al pensum oficial o al
   catálogo) y abre la propuesta en GitHub.
3. Un bot valida los cambios y abre un pull request. Si reporta un error, edita el issue y lo vuelve
   a revisar.

Necesitas una cuenta de GitHub. Si no tienes, usa **Dudas y sugerencias** en el menú ⋯.

## Antes de abrir un pull request

```bash
npm run lint
npm run test:run
npm run build
```

`allRegisteredDatasets.test.ts` y `generaleducationcompliance.test.ts` validan el JSON y los
requisitos de grado.

## Agregar una carrera o un pensum nuevo

Guía actualizada al estado actual del repositorio.

> **Nota de arquitectura:** desde la migración de `dataRegistry`, agregar una carrera nueva
> requiere solo editar archivos de datos y configuración — no hay que tocar ningún archivo
> de infraestructura TypeScript como imports o registros estáticos.

---

### Resumen: qué hay que tocar

| Paso | Archivo | Obligatorio |
|---|---|---|
| 0 | `lib/generaleducationrequirements.ts` + dataset | ✓ siempre |
| 1 | `data/faculties/{faculty}/{career}/*.json` | ✓ siempre |
| 2 | `data/faculties/index.json` | ✓ siempre |
| 3 | `lib/careerRulesetConfigRegistry.ts` | ✓ siempre |
| — | `lib/dataRegistry.ts` | ✗ ya no hace falta |

---

### Paso 0: Requisitos de educación general (obligatorio)

La universidad exige requisitos de grado a **toda** carrera de pregrado. De estos, 6 son verificables
automáticamente contra el pensum (el test los audita) y 2 son puramente informativos (no son
cursos de malla, se cumplen con la oferta semestral o son un trámite):

**Verificables contra el pensum (van en `courses[]` con `generalEducationTag`):**
1. CBU (ciclo básico universitario)
2. Curso de comunicación (Escritura I/II o Pensar, Comunicar y Colaborar; etiqueta `espanol-escritura`).
   Ojo: no cumple el requisito de Español, que es la Prueba de Logro de Español (ver abajo).
3. Constitución y Democracia *(exento solo Derecho)*
4. Lectura en inglés
5. Dominio de idioma extranjero
6. CLE (mínimo 6 créditos de Cursos Libres de Electiva)

**Informativos (NO van como curso — ver "Cómo cumplirlos" abajo):**
- Formación Ética (tipo Épsilon)
- Prueba de Logro de Español *(solo pensums anteriores a 2026-20)*

**El test `generaleducationcompliance.test.ts` falla si tu carrera no cumple los 6 requisitos
verificables. No puedes ignorarlo.** La única salida es que el pensum oficial de verdad venga así
(por ejemplo, Música dibuja su CLE con 0 créditos): en ese caso agrega el archivo a
`KNOWN_PENDING_MIGRATION` (o su carpeta a `KNOWN_PENDING_MIGRATION_PREFIXES`) con un comentario
que explique la causa.

#### Cómo cumplirlos

En `lib/generaleducationrequirements.ts` hay una constante `NEW_CAREER_GENERAL_EDUCATION_TEMPLATE`
con los cursos base listos para los 6 requisitos verificables. Escoge la plantilla según el año
de inicio del pensum:

- `'new-2026-2'` — para pensums 2026-20 en adelante (CBU de 5 cursos / 15 créditos, códigos `CBUC`/`CBUH`/`CBUT`)
- `'legacy-pre-2026-2'` — para pensums anteriores (CBU de 7 cursos / 14 créditos, códigos `CBCO`/`CBCA`/`CBPC`)

Copia esos cursos en el array `courses` de tu dataset. Cada uno ya trae su `generalEducationTag`
correcto — no lo elimines.

Asegúrate de que tus cursos de libre elección tengan `"generalEducationTag": "cle"` y sumen
al menos 6 créditos.

**Formación Ética y Prueba de Logro de Español NO van en `courses[]`.** No crees cursos tipo
`ETICA-9999` o `LOGRO-ESP-9999` — ese patrón se eliminó explícitamente porque generaba cajas
duplicadas/falsas en el mapa. En vez de eso, agrega (o confirma) la entrada de tu ruleset en
`lib/electivesInfoRegistry.ts`:

- `pruebaLogroEspanol` solo aplica a pensums anteriores a 2026-20: agrégalo (`pruebaLogroEspanol,`)
  únicamente si tu ruleset usa `cbuModel: 'legacy-pre-2026-2'`. Un test exige que coincidan.
- `tipoEpsilon` es opcional por ruleset. Si no registras uno propio, tu carrera cae a
  `'legacy-default'` (genérico, sin aclarar si aplica sin condición o solo en transición). Si tu
  carrera tiene una regla de transición 2026-20 como ISIS, registra tu propio `tipoEpsilon` con
  el `importantNote` correspondiente (mirá `isis-2025` vs `isis-2026-2` como ejemplo de los dos
  casos: aplica sin condición vs. solo aplica en transición con ≥100 créditos).

Registra tu ruleset en `lib/generaleducationrequirements.ts`:

```ts
// En CAREER_GENERAL_EDUCATION_COMPLIANCE:
'mi-carrera-2026': { cbuModel: 'new-2026-2' }

// Si la carrera es Derecho (exenta de Constitución):
'derecho-2026': { cbuModel: 'new-2026-2', constitucionExempt: true }
```

#### Pensums anteriores a 2026-20: transición automática

Si el pensum que agregas es **anterior a la reforma** (CBU de 7 cursos de 2 créditos y Escritura
I/II), regístralo con `cbuModel: 'legacy-pre-2026-2'`. Con eso queda cubierto por la transición
2026-20 (`lib/generalEducationTransition.ts`): la app calcula el caso del estudiante (#1–#5), ajusta
los CBU pendientes a 3 créditos, reemplaza Escritura por Pensar, Comunicar y Colaborar cuando toca y
agrega el CLE adicional. Para que funcione, el dataset debe traer `ESCR-1101`, `ESCR-1102` y un curso
común de Colombia reconocible (código `CBCC-…`/`CBUC-…`, o un único curso `cbu-colombia`), y cada
cupo de CBU con su área (`cbu-cultura-artes-humanidades`, `cbu-pensamiento-cientifico`,
`cbu-colombia` o `cbu-libre`): al marcarlo, la app pregunta con qué curso se cumplió (CBCA/CBPC/CBCO
de 2 créditos o CBUH/CBUT de 3) y de ahí saca sus créditos y su área. Agrega
también el dataset a `DATASET_RULESETS` en `lib/__tests__/generalEducationTransition.test.ts`; ese
test falla si un ruleset antiguo no se puede evaluar.

El test `lib/__tests__/generaleducationcompliance.test.ts` toma el ruleset de cada dataset directamente de
`data/faculties/index.json`, así que no hay que registrarlo ahí a mano.

---

### Paso 1: Crear los archivos JSON

Ruta de los datos:

```
data/faculties/{faculty}/{career}/
```

#### Formato mínimo de un dataset de cursos

```json
{
  "courses": [
    {
      "code": "CARR-1001",
      "name": "Nombre del curso",
      "credits": 3,
      "prereq": [],
      "coreq": [],
      "semester": 1,
      "description": "Descripción breve",
      "category": ["Área del curso"],
      "generalEducationTag": null
    }
  ]
}
```

Campos mínimos obligatorios: `code`, `name`, `credits`, `prereq`, `coreq`, `semester`.

Los cursos de educación general deben tener el campo `generalEducationTag` con el valor
correcto según la plantilla del Paso 0 (por ejemplo `"cbu-colombia"`, `"cle"`,
`"espanol-escritura"`, etc. — ver el tipo `GeneralEducationTag` en `lib/types.ts` para la lista
completa. Formación Ética y Prueba de Logro NO son valores válidos: no son cursos).

#### Formato de homologaciones (opcional)

Solo si la carrera tiene vistas contraparte que se homologan entre sí:

```json
{
  "newToOld": {
    "CARR-2001": ["CARR-OLD-1001"]
  },
  "oldToNew": {
    "CARR-OLD-1001": ["CARR-2001"]
  }
}
```

#### Formato de electivas reguladas (opcional)

Solo si la carrera tiene electivas científicas o de otra ingeniería como ISIS:

```json
{
  "semesters": {
    "2025-2": [
      { "code": "ABCD-1234", "name": "Nombre electiva" }
    ]
  }
}
```

---

### Paso 2: Registrar en `data/faculties/index.json`

Este es el único archivo que define qué carreras, vistas y archivos existen.
**La carga de todos los JSON es automática desde aquí — no hay que registrar imports.**

#### Ejemplo mínimo (carrera sin electivas ni homologaciones)

```json
{
  "id": "mi-carrera",
  "name": "Mi Carrera (CARR)",
  "views": [
    {
      "id": "2026",
      "label": "Pensum 2026",
      "kind": "coursemap",
      "file": "courses-carr-2026.json",
      "ruleset": "carr-2026",
      "helpPanelId": null,
      "isReferenceCurriculum": true,
      "referenceCurriculumViewId": "2026"
    }
  ]
}
```

#### Con homologaciones entre dos vistas

```json
{
  "id": "mi-carrera",
  "name": "Mi Carrera (CARR)",
  "views": [
    {
      "id": "nuevo",
      "label": "Pensum nuevo (2026+)",
      "kind": "coursemap",
      "file": "courses-carr-nuevo.json",
      "ruleset": "carr-nuevo",
      "helpPanelId": null,
      "isReferenceCurriculum": true,
      "referenceCurriculumViewId": "nuevo",
      "counterpartViewId": "antiguo",
      "homologationsViewId": "homologaciones"
    },
    {
      "id": "antiguo",
      "label": "Pensum antiguo",
      "kind": "coursemap",
      "file": "courses-carr-antiguo.json",
      "ruleset": "carr-antiguo",
      "helpPanelId": null,
      "counterpartViewId": "nuevo",
      "referenceCurriculumViewId": "nuevo"
    },
    {
      "id": "homologaciones",
      "label": "Homologaciones",
      "kind": "homologations",
      "file": "homologations-carr.json",
      "ruleset": "carr-nuevo",
      "referenceCurriculumViewId": "nuevo"
    }
  ]
}
```

#### Con electivas reguladas

Si la carrera tiene electivas científicas o de otra ingeniería, añade `electivesFiles` al nivel de la carrera (no de la vista):

```json
{
  "id": "mi-carrera",
  "name": "Mi Carrera (CARR)",
  "electivesFiles": {
    "science": "electives-science-carr.json",
    "engineering": "electives-engineering-carr.json"
  },
  "views": [ ... ]
}
```

Si la carrera no tiene electivas reguladas, simplemente omite `electivesFiles` y el panel no aparecerá.

#### Campos de una vista `coursemap`

| Campo | Obligatorio | Descripción |
|---|---|---|
| `id` | ✓ | Identificador único (forma la URL) |
| `kind` | ✓ | `"coursemap"` |
| `file` | ✓ | Nombre del JSON de cursos en la carpeta de la carrera |
| `ruleset` | ✓ | ID del ruleset (debe existir también en `rulesets` del mismo JSON) |
| `label` | ✓ | Texto que aparece en la UI |
| `helpPanelId` | — | ID del panel de ayuda, o `null` |
| `isReferenceCurriculum` | — | `true` si es la vista de referencia principal |
| `referenceCurriculumViewId` | — | ID de la vista de referencia curricular |
| `counterpartViewId` | — | Vista contraparte para homologación |
| `homologationsViewId` | — | Vista de homologaciones asociada |

#### Ruleset en `index.json`

Añade también la definición del ruleset bajo `rulesets`:

```json
"carr-2026": {
  "id": "carr-2026",
  "careerPrefix": "CARR",
  "threeHundredSeriesPattern": "CARR-3",
  "homologationRules": {
    "default": {
      "condition": "true",
      "newCredits": 3,
      "warning": null,
      "isPartialHomologation": false
    }
  }
}
```

---

### Paso 3: Registrar el ruleset en `lib/careerRulesetConfigRegistry.ts` (obligatorio)

**Este paso es fácil de saltarse porque el test de compliance NO lo detecta** — solo lo
detecta `npm run build`, con un error en tiempo de ejecución tipo `Ruleset not registered for
reform status resolution: mi-ruleset`. Si tu build falla con un mensaje así, es este paso.

Este archivo define las políticas curriculares de cada ruleset: tope de créditos por semestre,
identificación de CBUs, créditos totales, comportamiento de homologaciones. `creditCapPolicy` y
`helpPanelId` son obligatorios; el resto es opcional pero conviene copiarlo tal cual si tu
carrera es un pensum 2026-2 "normal" (mismo tope de créditos que ISIS/IQUI/Civil):

```ts
// Carrera nueva, pensum 2026-2 en adelante — copiar y ajustar totalCredits
'mi-carrera-2026': {
  creditCapPolicy: {
    kind: 'normative',
    capsByEnrollmentSemester: {
      first: 16,
      second: 18,
      thirdOrMore: 18,
    },
    extracreditation: {
      enabledFromEnrollmentSemester: 3,
      maxCredits: 21,
      eligibility: 'unknown',
    },
    exclusions: {
      codePrefixes: ['LENG-', 'RLEC'],
      nameIncludes: ['ingles', 'inglés', 'herramientas para la vida universitaria', 'deporte'],
      tagIncludes: ['Idiomas', 'idiomas', 'Deporte', 'deporte', 'Vida universitaria', 'vida universitaria'],
    },
  },
  cbuIdentification: {
    codePrefixes: ['CBU'],
    allowLegacyCBUPrefixFallback: true,
  },
  helpPanelId: null,
  academicBehavior: {
    totalCredits: 134, // AJUSTAR: total real de créditos del pensum de tu carrera
    freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
    freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
    semesterCompletionIncludeCodePrefixes: ['ELEC'],
  },
  optionalCoursesIdentification: {
    cleCodePrefixes: ['CLE-'],
    professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
    scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
  },
  reverseHomologationBehavior: {
    wildcardRules: {},
  },
},
```

**Atajo:** si tu pensum es 2026-20 "normal" y no necesita colores de área ni reglas de
homologación propias, usa el helper `standardCareerRuleset`, en una línea:

```ts
'mi-carrera-2026': standardCareerRuleset(134), // total de créditos del pensum
```

Si el plan oficial sugiere semestres por encima del tope normativo (como Medicina), pásale un tope
propio como segundo argumento: `standardCareerRuleset(251, { kind: 'none', defaultMaxCreditsPerSemester: 27, maxCreditsPerSemesterWithApproval: 27 })`.

Para un pensum **legacy pre-2026-2** (tope de créditos no normativo, como `isis-old`), usa
`creditCapPolicy: { kind: 'none', defaultMaxCreditsPerSemester: 20, maxCreditsPerSemesterWithApproval: 25 }`
en su lugar — mirá `isis-old` en este mismo archivo como referencia exacta.

Si tu carrera comparte departamento con otra ya existente (por ejemplo, Ambiental comparte el
departamento ICYA con Civil), el `careerPrefix`/`threeHundredSeriesPattern` en `index.json`
puede repetirse entre ambas — son el prefijo real de curso de la universidad, no el `id` de la carrera.
El `id` de la carrera (y su carpeta en `data/faculties/{facultad}/`) sigue siendo propio y plano
por carrera, no anidado por departamento — ver la nota en "Lo que sí hay que cuidar" abajo.

---

### Paso 4: Validar

```bash
npm run build
npm run test:run
```

Prueba las rutas nuevas en el navegador:

```
http://localhost:3000/{faculty}/{mi-carrera}/{view-id}
```

`allRegisteredDatasets.test.ts` carga y valida CADA dataset registrado en el catálogo (cursos,
homologaciones, electivas) — si tu JSON nuevo tiene un campo mal formado, falla ahí mismo con el
nombre exacto del archivo y el campo culpable, sin que tengas que abrir la vista en el navegador.
El test de compliance fallará con mensajes claros si falta algún requisito de educación general.
El build fallará si el `ruleset` de una vista no está registrado en `careerRulesetConfigRegistry.ts`.

---

### Notas importantes

**Lo que ya NO hay que hacer:**

- ~~Editar `lib/dataRegistry.ts`~~ — ya no existe como registro activo. La carga es completamente dinámica.
- ~~Registrar imports manuales~~ — `index.json` es suficiente.

**Lo que sí hay que cuidar:**

- El `generalEducationTag` de los cursos base es lo que usa el validador automático. No lo elimines ni cambies sin entender el impacto.
- El campo `referenceCurriculumViewId` debe apuntar a una vista que exista en `views`. Si apunta a una vista inexistente, el build puede fallar silenciosamente en runtime.
- El `ruleset` de cada vista debe existir tanto en `index.json["rulesets"]` como en `careerRulesetConfigRegistry`. Si falta en uno de los dos, habrá errores en runtime.
- La carpeta del dataset (`data/faculties/{facultad}/{career.id}/`) es siempre **plana**, un nivel por carrera — el resolver arma la ruta como `data/faculties/${faculty}/${career}/${archivo}` y ese `${career}` es exactamente `career.id`, usado también en la URL y en las storage keys del navegador. No se puede anidar por departamento (ej. `icya/civil`) sin un refactor de rutas de Next.js; si dos carreras comparten departamento (Civil y Ambiental comparten ICYA), lo que se comparte es el `careerPrefix` en `rulesets` y el prefijo de los códigos de curso — no la carpeta.
- `description` en cada curso es opcional pero mejora la UI del panel de detalle.
- Si tu pensum tiene casillas de electiva (`ELEC-…`, `EP-…`, bolsas), puedes decir qué cursos sirven
  en cada una agregando la carrera a `data/referencias/reglas-electivas.json` (ver «6.6 Casillas de electiva» en la sección Arquitectura, más abajo).

## Arquitectura

### 1. Visión general

PensuMovil es una aplicación Next.js que permite a estudiantes universitarios visualizar y planificar su pensum académico. Hoy soporta 43 carreras (77 vistas de pensum) en 11 facultades. Las 9 de Ingeniería — **ISIS** (Sistemas), **IQUI** (Química), **Civil**, **Ambiental**, **IIND** (Industrial), **IBIO** (Biomédica), **IELC** (Electrónica), **IELE** (Eléctrica) e **IMEC** (Mecánica). Las otras 34 (Administración, Economía, Ciencias, Medicina, Arquitectura y Diseño, Artes y Humanidades, Interdisciplinares, Derecho, Ciencias Sociales y Educación) todavía no se han verificado contra el pensum oficial. Ver `data/faculties/index.json` para la lista siempre actualizada.

**Principio de diseño central:** `data/faculties/index.json` es la única fuente de verdad sobre qué carreras, versiones y archivos existen. Todos los demás sistemas derivan de ahí — no hay listas hardcodeadas en TypeScript.

---

### 2. Estructura de directorios

```
pensumovil/
├── app/                              # Rutas Next.js (App Router)
│   ├── [faculty]/[career]/[view]/    # Ruta canónica de cada pensum
│   ├── [faculty]/[career]/           # Página de selección de vista
│   ├── antiguo/ nuevo/               # Redirecciones legacy → ruta canónica
│   ├── pensumovil/                   # Prefijo legacy → redirecciones
│   ├── globals.css                   # Base de Tailwind y variables de tema
│   └── malla.css                     # Diseño de malla: colores (claro/oscuro), tarjeta con cinta, barra, panel, modales, tutorial
│
├── components/
│   ├── CourseMap.tsx                 # Orquestador principal del mapa de cursos
│   ├── CourseMap.test.tsx            # Smoke test: monta, renderiza, marca completado
│   ├── SemesterColumn.tsx            # Columna de semestre (drag & drop)
│   ├── CourseMapContainer.tsx        # Construye indexes, envuelve CourseMap
│   ├── PensumShell.tsx               # Alterna modo coursemap / homologaciones
│   ├── CourseNode.tsx                # Tarjeta individual de materia
│   ├── ThemeToggle.tsx               # Botón de tema claro/oscuro (flotante o dentro de una cabecera)
│   ├── malla/
│   │   ├── HomeMalla.tsx             # Inicio: malla de carreras por facultad, buscador, "Seguir donde ibas"
│   │   ├── homeData.ts               # Arma los datos del inicio desde index.json
│   │   └── CareerVersions.tsx        # Página de carrera: Cálculo/Precálculo y versiones del pensum como tarjetas
│   ├── OptionalCourseModal.tsx       # Elegir cómo contar un curso optativo/adicional (+ .test.tsx)
│   ├── ReverseHomologationModal.tsx  # Elegir con qué curso antiguo se homologa uno nuevo (+ .test.tsx)
│   ├── HomologationModal.tsx         # Selección simple de homologación (sin wildcard rules)
│   ├── HomologationsCoursesModal.tsx # Lista de cursos homologables
│   ├── HomologationsViewer.tsx       # Vista comparativa antiguo/nuevo
│   ├── ElectivasInfoModal.tsx        # Contenido informativo de electivas por ruleset
│   ├── course-map/                   # Subcomponentes extraídos de CourseMap
│   │   ├── CourseDetailPanel.tsx     # Detalle de materia (pestaña Detalle del panel lateral + hoja en celular)
│   │   ├── CourseMapToolbar.tsx      # Barra: volver, versión y matemáticas, buscador, créditos, Compartir y menú ⋯ (hoja "Más" en celular)
│   │   ├── MoveNoticeToast.tsx       # Aviso "Moviste X al semestre N · Deshacer" (y Rehacer después de deshacer)
│   │   ├── MoveCourseSheet.tsx       # Elegir semestre destino ("Mover a otro semestre")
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
    ├── courseAccents.ts              # Colores por área curricular (Sistemas: los del plan de estudios oficial)
    ├── catalogDisplay.ts             # Código y nombre corto de carrera, color de facultad, texto de la cinta
    ├── entryPreference.ts            # Preferencia Cálculo Diferencial / Precálculo (compartida entre carreras)
    ├── contact.ts                    # Correo de contacto y aviso de "no afiliado a la universidad"
    ├── curriculumConfig.ts           # Configuración del pensum (créditos, políticas)
    ├── careerRulesetConfigRegistry.ts # Políticas declarativas por ruleset
    ├── viewRegistry.ts               # Resuelve views del catálogo a tipos tipados
    ├── graph.ts                      # Cálculo de prerrequisitos y estado de cursos
    ├── officialPrerequisites.ts      # Reglas oficiales de prerrequisitos: parser Y/O y evaluación (ruta alternativa de desbloqueo)
    ├── areaProgress.ts               # Créditos aprobados vs. créditos del plan por área (categoría) del pensum
    ├── courseEquivalences.ts         # Equivalencias de códigos de la reforma 2026-20
    ├── electiveSlotRules.ts          # Reglas de qué cursos sirven en cada casilla de electiva
    ├── useCourseLayout.ts            # Hook: layout de semestres, drag & drop, historial (deshacer y rehacer)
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
    │   ├── useGuidedTour.ts          # Tutorial guiado (driver.js); pasos en lib/tours/
    │   └── useCourseNodeRenderer.tsx # Renderiza tarjetas de curso (agrupadas CLE, pareadas electiva-prof)
    ├── services/
    │   ├── homologationService.ts    # Merge y construcción de mapas de homologación
    │   └── optionalCoursesService.ts # Lógica de cursos optativos
    └── __tests__/                    # Tests de Vitest
```

---

### 3. Flujo de datos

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

### 4. Capa de datos

#### 4.1 `data/faculties/index.json` — la fuente de verdad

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

#### 4.2 Carga dinámica — `careerCatalogResolver.ts`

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

### 5. Capa de componentes

#### 5.1 Jerarquía y responsabilidades

```
PensumShell          → decide modo (coursemap / homologations)
└── CourseMapContainer → construye buildIndexes, pasa props
    └── CourseMap    → estado + handlers + composición
        ├── CourseMapToolbar    → barra y menú ⋯ (stateless)
        ├── MoveNoticeToast     → aviso con Deshacer / Rehacer
        ├── SemesterColumnsGrid → DndContext + columnas droppables × N
        │   └── SemesterColumn × N → columna droppable
        │       └── CourseNode × N → tarjeta de materia
        ├── SidePanel / SidePanelSheet → Progreso, Detalle e Historial (solo cuando se piden)
        ├── CourseDetailMobilePanel  → detalle < lg (desde ahí se mueve una materia en celular)
        └── CourseDetailDesktopPanel → detalle ≥ lg (dentro de SidePanel)
            └── ElectiveSelectorPanel × 0-2
```

#### 5.2 Contrato de `CourseMap.tsx`

`CourseMap` es el único componente con estado complejo. Sus responsabilidades son:

- Inicializar y sincronizar estado desde `localStorage`
- Calcular todos los `useMemo` derivados (statuses, créditos, accents, candidatos de homologación)
- Definir todos los handlers de usuario
- Construir `detailPanelProps` y `toolbarProps` y pasarlos a los subcomponentes

**No tiene lógica de renderizado compleja** — eso vive en los subcomponentes.

#### 5.3 `CourseMapToolbar` y la interacción del mapa

Barra superior. En escritorio: ← volver, carrera y un selector que junta la versión del pensum y con
qué matemáticas empezó el estudiante, el buscador, los créditos (abren o cierran el progreso),
Compartir y el menú ⋯. En celular: la misma cabecera compacta, chips de créditos, requisitos y
Compartir, y el ⋯ abre una hoja con las mismas opciones (`menuItems` se arma una vez para los dos).

Sus props se agrupan en:

- Pensum: `careerLabel`, `viewLabel`, `viewOptions`, `entryOptions` (enlaces normales, para no
  depender del router de Next)
- Layout: `onFormat`, `onResetLayout`, `onOpenHistory`
- Áreas: `areaKeys`, `selectedAreas`, `onToggleArea`, … (franja de filtro bajo la barra)
- Exportar / compartir: `onExportPdf`, `onGenerateShareLink`
- Progreso: `completedCredits`, `totalCredits`, `requirementsSummary`, `onOpenProgress`,
  `isSidePanelOpen`

Interacción de las materias (`CourseNode`, `CourseListRow`):

- La cinta de color marca o desmarca la materia; el resto de la tarjeta abre su detalle.
- Arrastrar está siempre disponible en escritorio: empieza solo si el mouse se mueve 6 px con el
  botón apretado (`PointerSensor` con `distance: 6`), así un clic nunca mueve nada. En pantallas
  táctiles hay que mantener presionado (`TouchSensor`, 300 ms). En el celular la lista no arrastra:
  se mueve desde el detalle.
- Deshacer y rehacer no tienen botones en la barra: el aviso de `MoveNoticeToast`, el historial del
  panel y Ctrl+Z / Ctrl+Y (`CourseMap.tsx`).

Los nombres accesibles que usan las pruebas son "Más opciones" (botón ⋯; el de escritorio tiene
`aria-haspopup="menu"`), "Compartir", "Descargar PDF" y "Marcar {código} como aprobada".

#### 5.4 `ElectiveSelectorPanel`

Maneja su propio estado de búsqueda (`useState` interno). Recibe `kind: 'science' | 'engineering'` para parametrizar el título y el texto vacío. Las instancias de science y engineering son independientes (queries de búsqueda separadas).

#### 5.5 `CourseDetailPanel`

Exporta **dos componentes nombrados**, no uno con `variant`:

- `CourseDetailMobilePanel` — hoja inferior, visible `< lg`
- `CourseDetailDesktopPanel` — con `embedded`, dentro de la pestaña Detalle del panel lateral (`≥ lg`)

Se usa un objeto `detailPanelProps: CourseDetailPanelProps` en `CourseMap` para construir las props una sola vez y hacer spread en ambos.

#### 5.6 `useHomologationSync`

Hook que encapsula el patrón repetido de sincronización de homologaciones entre el pensum actual y su contraparte. API:

```typescript
const { homologations, loadHomologations, applyHomologation, removeHomologationSync, clearHomologations }
  = useHomologationSync({ storageKey, otherVersionKey })
```

---

### 6. Sistema de reglas curriculares

#### 6.1 `curriculumConfig.ts`

Produce un objeto `CurriculumConfig` que centraliza todas las políticas de un pensum:

- Tope de créditos (`creditCapPolicy`)
- Identificación de CBUs
- Identificación de cursos optativos
- Comportamiento de homologación inversa
- `viewId`, `storageKey`, `ruleset`, `faculty`, `career`

La función `createCurriculumConfig()` recibe un objeto con estos campos y construye la config consultando `careerRulesetConfigRegistry`.

#### 6.2 `careerRulesetConfigRegistry.ts`

Registro declarativo de políticas por ruleset. Agregar un nuevo ruleset aquí (junto con su entrada en `index.json`) es suficiente para que la app lo soporte.

Las carreras fuera de Ingeniería comparten la misma configuración a través del helper `standardCareerRuleset(totalCredits, creditCapPolicy?)`: tope normativo 16/18/18 y códigos de marcador unificados, cambiando solo el total de créditos. Medicina le pasa un tope propio de 27 créditos porque su plan oficial sugiere semestres más cargados.

#### 6.3 `generaleducationrequirements.ts`

Define y valida los 6 requisitos de educación general verificables automáticamente contra el
pensum (`courses[]`). Formación Ética y Prueba de Logro de Español **no están aquí** — no son
cursos de malla, se cumplen con cualquier curso de la oferta semestral marcado como tal (o son un
trámite), y por lo tanto no son verificables contra el pensum estático; su contenido informativo
vive en `electivesInfoRegistry.ts`:

1. CBU (ciclo básico universitario)
2. Español (Escritura / Pensar-Comunicar-Colaborar)
3. Constitución y Democracia (exento solo Derecho)
4. Idioma extranjero: lectura en inglés
5. Idioma extranjero: dominio de una lengua extranjera
6. CLE (Cursos de Libre Elección), mínimo 6 créditos

El test `generaleducationcompliance.test.ts` valida automáticamente todos los datasets activos contra estos requisitos usando `loadAllCoursesFromCatalog()`. El ruleset de cada dataset lo lee de `data/faculties/index.json`, así que no hay una lista manual que mantener. Los datasets con incumplimientos conocidos y documentados (IQUI 2025 precálculo y las 18 vistas de Música) están en `KNOWN_PENDING_MIGRATION` / `KNOWN_PENDING_MIGRATION_PREFIXES`.

#### 6.4 Prerrequisitos oficiales (`officialPrerequisites.ts`)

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

#### 6.5 Equivalencias de la reforma (`courseEquivalences.ts`)

`data/referencias/equivalencias.json` lista cursos que se aprobaron con un código anterior y cuentan
como un curso del pensum 2026-20 (`DERE-1300 → CCDE-1101`, `FISI-1018 → FISI-1518`, los DERE → DCHO
de Derecho…). Cada regla tiene `modo`: `cualquiera` (cualquier código viejo sirve, y al revés) o
`todos` (Escritura 1 + 2 → Pensar, Comunicar y Colaborar). Las marcadas `porConfirmar` (equivalencia
por nombre y tema) se muestran con una etiqueta, pero no se usan para desbloquear cursos.

Se usan en tres lugares: el detalle del curso (`CourseEquivalencesInfo.tsx`: "Si viste DERE-1300,
cuenta como este curso" o "Ahora este curso es CCDE-1101"), la búsqueda (un código anterior encuentra
el curso, `aliases` en `lib/courseSearch.ts`) y las reglas oficiales de prerrequisitos (un código
viejo de la regla cuenta si se aprobó su equivalente confirmado).

#### 6.6 Casillas de electiva (`electiveSlotRules.ts`)

`data/referencias/reglas-electivas.json` dice, por carrera (`"{facultad}/{carrera}"`), qué cursos
caben en cada casilla de electiva: una lista, prefijos de código y/o un nivel mínimo, con los créditos
de la bolsa. Hoy cubre ISIS, IIND, Administración, Derecho, Civil y Mecánica; las reglas `porConfirmar`
se dedujeron de la descripción del plan. Toda casilla `CLE-n` de cualquier carrera muestra además la
regla general de libre elección. Es informativo: el detalle del curso lo muestra en "Qué cursos sirven
aquí" (`ElectiveSlotRuleInfo.tsx`), salvo en las casillas que ya tienen selector de electivas (ISIS).
Para agregar una carrera, añade su entrada con los códigos de casilla de su pensum: el test
`electiveSlotRules.test.ts` verifica que existan.

---

### 7. Sistema de homologaciones

Las homologaciones permiten marcar una materia del pensum antiguo como equivalente a una del nuevo.

#### Flujo técnico

1. El usuario selecciona una materia y elige una homologación
2. `useHomologationSync.applyHomologation()` llama `addHomologation(newCode, oldCode)` en **ambos** storageKeys (pensum actual y contraparte)
3. Luego hace merge de ambos mapas con `mergeHomologationMappings()` para manejar el caso de que el usuario cambie de vista
4. El estado resultante se persiste en `localStorage` y se refleja en la UI

#### Archivos clave

| Archivo | Rol |
|---|---|
| `lib/hooks/useHomologationSync.ts` | Estado + operaciones (add/remove/clear) |
| `lib/services/homologationService.ts` | `mergeHomologationMappings`, `buildInverseHomologationMap` |
| `lib/homologations.ts` | Carga del dataset `homologations-*.json` |
| `lib/storage.ts` | Persistencia: `getHomologations`, `addHomologation`, etc. |

---

### 8. Sistema de electivas

#### Electivas científicas y de ingeniería (ISIS)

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

### 9. Persistencia y estado local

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

### 10. Tests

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
