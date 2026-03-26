# Cómo Agregar Una Carrera O Un Nuevo Pensum

Guía actualizada al estado real del repositorio.

## Resumen corto

Para agregar una carrera/pensum debes cambiar 3 bloques:

1. Catálogo: `data/faculties/index.json`
2. Datasets: `data/faculties/{faculty}/{career}/*.json`
3. Registro de imports: `lib/dataRegistry.ts`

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
      "description": "No information available.",
      "credits": 3,
      "prereq": [],
      "coreq": [],
      "tags": ["Fundamentos"],
      "semester": 1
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
