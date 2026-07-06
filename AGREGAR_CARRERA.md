# Cómo Agregar Una Carrera O Un Nuevo Pensum

Guía actualizada al estado real del repositorio.

## Resumen corto

Para agregar una carrera/pensum debes cambiar 4 bloques:

1. **Requisitos de Educación General obligatorios** (ver Paso 0 — no es opcional)
2. Catálogo: `data/faculties/index.json`
3. Datasets: `data/faculties/{faculty}/{career}/*.json`
4. Registro de imports: `lib/dataRegistry.ts`

## Paso 0: Requisitos de Educación General obligatorios (TODA carrera los necesita)

Uniandes exige 7 requisitos de grado a **cualquier** estudiante de pregrado, sin importar
la carrera (fuente: https://registroapps.uniandes.edu.co/RequisitosPregrado/Inicio.php):
CBU, Español, Constitución y Democracia (exento solo Derecho), Formación Ética, Lectura en
Inglés, Dominio de idioma extranjero, Prueba de Logro de Español, y CLE (mínimo 6 créditos).

**Esto ya no se resuelve copiando cursos "a ojo".** Existe una plantilla y un validador
automático en `lib/generalEducationRequirements.ts`:

1. Copia el bloque que corresponda de `NEW_CAREER_GENERAL_EDUCATION_TEMPLATE`:
   - `'new-2026-2'` si la carrera arranca en 2026-20 o después (CBU de 5 cursos / 15 créditos).
   - `'legacy-pre-2026-2'` si es un pensum anterior (CBU de 7 cursos / 14 créditos).
2. Pega esos cursos dentro del arreglo `courses` de tu dataset nuevo. Cada uno ya trae su
   `generalEducationTag` correcto — **no lo borres**, es lo que usa el validador.
3. Asegúrate de que tus propios cursos de libre elección (CLE) tengan
   `"generalEducationTag": "cle"` y sumen al menos 6 créditos.
4. Si tu carrera es Derecho (exenta de Constitución y Democracia), no incluyas el curso
   `DERE-1300` y marca `constitucionExempt: true` en el paso 3 de abajo.

Luego registra tu ruleset en **dos** archivos (el test falla si falta alguno):

- `lib/generalEducationRequirements.ts` → agrega tu ruleset a `CAREER_GENERAL_EDUCATION_COMPLIANCE`:
  ```ts
  'mi-carrera-2026': { cbuModel: 'new-2026-2' }, // o { cbuModel: '...', constitucionExempt: true }
  ```
- `lib/__tests__/generalEducationCompliance.test.ts` → agrega tu archivo a `DATASET_TO_RULESET`:
  ```ts
  'facultad/mi-carrera/courses-mi-carrera-2026.json': 'mi-carrera-2026',
  ```

Corre `npm run test:run`: si falta cualquiera de los 7 requisitos, el test
`generalEducationCompliance.test.ts` te dirá exactamente cuál y por qué, con mensajes como
`CBU: falta un curso etiquetado 'cbu-colombia'`. El build **no debe pasar** con esos errores
pendientes salvo que documentes la excepción explícitamente en `KNOWN_PENDING_MIGRATION`
dentro de ese mismo archivo (solo para deuda técnica ya existente, no para carreras nuevas).

## Paso 1: Crear datasets JSON


Ruta recomendada:

`data/faculties/{faculty}/{career}/`

### Formato de cursos

```json
{
  "courses": [
    {
      "code": "CARR-1001",
      "name": "Nombre del curso",
      "credits": "#",
      "prereq": [],
      "coreq": [],
      "semester": "#",
      "description": "Descripción",
      "category": ["Categorías"],
    }
  ]
}
```

Campos mínimos por curso: `code`, `name`, `credits`, `prereq`, `coreq`, `tags`.

### Formato de homologaciones (opcional)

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

## Paso 2: Registrar carrera y vistas en index.json

Agrega la carrera dentro de `faculties[].careers[]` y define sus `views`.

Ejemplo mínimo de vista coursemap:

```json
{
  "id": "2024",
  "label": "Pensum 2024",
  "kind": "coursemap",
  "file": "courses-carrera-2024.json",
  "ruleset": "carrera-2024",
  "helpPanelId": null,
  "isReferenceCurriculum": true,
  "referenceCurriculumViewId": "2024"
}
```

Si usas homologaciones, agrega una vista `kind: "homologations"` apuntando al JSON correspondiente.

## Paso 3: Registrar imports en dataRegistry.ts

Agrega:

1. Import del nuevo JSON.
2. Entrada en `coursesFiles`.
3. Si aplica, entrada en `homologationsFiles`.

El key debe tener este patrón:

`{faculty}/{career}/{file}.json`

## Paso 4: Validar

```bash
npm run build
npm run test:run
```

Prueba la ruta nueva:

`/{faculty}/{career}/{view}`

## Notas importantes

- El catálogo (`index.json`) define vistas y rulesets.
- `dataRegistry.ts` sigue siendo necesario para registrar datasets del build.
- Mantén `description` en cada curso para consistencia de UI.
- **El Paso 0 (requisitos de Educación General) es obligatorio, no opcional.** El test
  `lib/__tests__/generalEducationCompliance.test.ts` corre en cada `npm run test:run` y
  falla si una carrera nueva no trae los 7 requisitos con su `generalEducationTag`.