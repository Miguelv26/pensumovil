# Cómo agregar una carrera o un nuevo pensum

Guía actualizada al estado actual del repositorio.

> **Nota de arquitectura:** desde la migración de `dataRegistry`, agregar una carrera nueva
> requiere solo editar archivos de datos y configuración — no hay que tocar ningún archivo
> de infraestructura TypeScript como imports o registros estáticos.

---

## Resumen: qué hay que tocar

| Paso | Archivo | Obligatorio |
|---|---|---|
| 0 | `lib/generaleducationrequirements.ts` + dataset | ✓ siempre |
| 1 | `data/faculties/{faculty}/{career}/*.json` | ✓ siempre |
| 2 | `data/faculties/index.json` | ✓ siempre |
| 3 | `lib/careerRulesetConfigRegistry.ts` | ✓ siempre |
| — | `lib/dataRegistry.ts` | ✗ ya no hace falta |

---

## Paso 0: Requisitos de educación general (obligatorio)

Uniandes exige requisitos de grado a **toda** carrera de pregrado. De estos, 6 son verificables
automáticamente contra el pensum (el test los audita) y 2 son puramente informativos (no son
cursos de malla, se cumplen con la oferta semestral o son un trámite):

**Verificables contra el pensum (van en `courses[]` con `generalEducationTag`):**
1. CBU (Ciclo Básico Uniandino)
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

### Cómo cumplirlos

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

### Pensums anteriores a 2026-20: transición automática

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

## Paso 1: Crear los archivos JSON

Ruta de los datos:

```
data/faculties/{faculty}/{career}/
```

### Formato mínimo de un dataset de cursos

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

### Formato de homologaciones (opcional)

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

### Formato de electivas reguladas (opcional)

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

## Paso 2: Registrar en `data/faculties/index.json`

Este es el único archivo que define qué carreras, vistas y archivos existen.
**La carga de todos los JSON es automática desde aquí — no hay que registrar imports.**

### Ejemplo mínimo (carrera sin electivas ni homologaciones)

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

### Con homologaciones entre dos vistas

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

### Con electivas reguladas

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

### Campos de una vista `coursemap`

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

### Ruleset en `index.json`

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

## Paso 3: Registrar el ruleset en `lib/careerRulesetConfigRegistry.ts` (obligatorio)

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
puede repetirse entre ambas — son el prefijo real de curso de Uniandes, no el `id` de la carrera.
El `id` de la carrera (y su carpeta en `data/faculties/{facultad}/`) sigue siendo propio y plano
por carrera, no anidado por departamento — ver la nota en "Lo que sí hay que cuidar" abajo.

---

## Paso 4: Validar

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

## Notas importantes

**Lo que ya NO hay que hacer:**

- ~~Editar `lib/dataRegistry.ts`~~ — ya no existe como registro activo. La carga es completamente dinámica.
- ~~Registrar imports manuales~~ — `index.json` es suficiente.

**Lo que sí hay que cuidar:**

- El `generalEducationTag` de los cursos base es lo que usa el validador automático. No lo elimines ni cambies sin entender el impacto.
- El campo `referenceCurriculumViewId` debe apuntar a una vista que exista en `views`. Si apunta a una vista inexistente, el build puede fallar silenciosamente en runtime.
- El `ruleset` de cada vista debe existir tanto en `index.json["rulesets"]` como en `careerRulesetConfigRegistry`. Si falta en uno de los dos, habrá errores en runtime.
- La carpeta del dataset (`data/faculties/{facultad}/{career.id}/`) es siempre **plana**, un nivel por carrera — el resolver arma la ruta como `data/faculties/${faculty}/${career}/${archivo}` y ese `${career}` es exactamente `career.id`, usado también en la URL y en las storage keys del navegador. No se puede anidar por departamento (ej. `icya/civil`) sin un refactor de rutas de Next.js; si dos carreras comparten departamento (Civil y Ambiental comparten ICYA), lo que se comparte es el `careerPrefix` en `rulesets` y el prefijo de los códigos de curso — no la carpeta.
- `description` en cada curso es opcional pero mejora la UI del panel de detalle.
- Marca la carrera con `(Alpha)` en su nombre hasta verificarla contra el pensum oficial.
- Si tu pensum tiene casillas de electiva (`ELEC-…`, `EP-…`, bolsas), puedes decir qué cursos sirven
  en cada una agregando la carrera a `data/referencias/reglas-electivas.json` (ver sección 6.6 de
  `Estructura_11_07_2026.md`).