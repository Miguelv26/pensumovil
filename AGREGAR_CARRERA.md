# Cómo Agregar una Nueva Carrera

Este sistema ahora es completamente **data-driven**. Para agregar una nueva carrera, solo necesitas:

## Paso 1: Crear los archivos JSON de datos

Crea la estructura de directorios y archivos JSON en `data/faculties/<facultad>/<carrera>/`:

```
data/faculties/
  <facultad>/
    <carrera>/
      courses-<carrera>-<version>.json
      homologations-<carrera>.json (si aplica)
```

Por ejemplo, para Ingeniería Industrial (IIND):
```
data/faculties/
  ingenieria/
    iind/
      courses-iind-2025.json
      courses-iind-old.json
      homologations-iind.json
```

## Paso 2: Actualizar data/faculties/index.json

Agrega la nueva carrera al catálogo con sus vistas:

```json
{
  "faculties": [
    {
      "id": "ingenieria",
      "name": "Facultad de Ingeniería",
      "careers": [
        {
          "id": "iind",
          "name": "Ingeniería Industrial (IIND)",
          "views": [
            {
              "id": "nuevo",
              "label": "Pensum IIND Nuevo (2025-2 en adelante)",
              "kind": "coursemap",
              "file": "courses-iind-2025.json"
            },
            {
              "id": "antiguo",
              "label": "Pensum IIND Antiguo (antes de 2025-2)",
              "kind": "coursemap",
              "file": "courses-iind-old.json"
            },
            {
              "id": "homologaciones",
              "label": "Homologaciones entre Pensums IIND",
              "kind": "homologations",
              "file": "homologations-iind.json"
            }
          ]
        }
      ]
    }
  ]
}
```

### Campos importantes:

- **kind**: `"coursemap"` para visualización de pensum, `"homologations"` para homologaciones
- **file**: nombre del archivo JSON en `data/faculties/<facultad>/<carrera>/`

## Paso 3: Registrar los imports en lib/dataRegistry.ts

Este es el **único paso que requiere tocar código**. Agrega los imports de los nuevos archivos JSON:

```typescript
// Imports existentes
import isis2025 from "@/data/faculties/ingenieria/isis/courses-isis-2025.json";
import isisOld from "@/data/faculties/ingenieria/isis/courses-isis-old.json";
import isisHomologations from "@/data/faculties/ingenieria/isis/homologations-isis.json";

// ⭐ Agrega los nuevos imports
import iind2025 from "@/data/faculties/ingenieria/iind/courses-iind-2025.json";
import iindOld from "@/data/faculties/ingenieria/iind/courses-iind-old.json";
import iindHomologations from "@/data/faculties/ingenieria/iind/homologations-iind.json";

export const coursesFiles: Record<string, CoursesDataset> = {
  "ingenieria/isis/courses-isis-2025.json": isis2025 as any,
  "ingenieria/isis/courses-isis-old.json": isisOld as any,
  // ⭐ Agrega las nuevas entradas
  "ingenieria/iind/courses-iind-2025.json": iind2025 as any,
  "ingenieria/iind/courses-iind-old.json": iindOld as any,
};

export const homologationsFiles: Record<string, Homologations> = {
  "ingenieria/isis/homologations-isis.json": isisHomologations as any,
  // ⭐ Agrega la nueva entrada
  "ingenieria/iind/homologations-iind.json": iindHomologations as any,
};
```

**Formato de las keys**: `"{faculty}/{career}/{file}"`

## ✅ ¡Listo!

Ahora tu nueva carrera estará disponible automáticamente en:
- `/ingenieria/iind` (lista de vistas)
- `/ingenieria/iind/nuevo` (pensum nuevo)
- `/ingenieria/iind/antiguo` (pensum antiguo)
- `/ingenieria/iind/homologaciones` (homologaciones)

## Ventajas del Sistema Data-Driven

✅ **Sin hardcode**: No hay referencias a carreras específicas en el código
✅ **Separación de datos**: Cada carrera tiene su localStorage independiente
✅ **Escalable**: Fácil agregar nuevas facultades y carreras
✅ **Flexible**: Puedes tener diferentes vistas por carrera
✅ **Compatible con export**: Los imports estáticos funcionan con `output: "export"` de Next.js

## Estructura de Archivos JSON

### courses-*.json
```json
{
  "courses": [
    {
      "code": "IIND-1000",
      "name": "Fundamentos de Ingeniería Industrial",
      "credits": 3,
      "semester": 1,
      "prerequisites": []
    }
  ]
}
```

### homologations-*.json
```json
{
  "newToOld": {
    "IIND-2025": ["IIND-1000", "IIND-1001"]
  },
  "oldToNew": {
    "IIND-1000": ["IIND-2025"],
    "IIND-1001": ["IIND-2025"]
  },
  "oldCourseNames": {
    "IIND-1000": "Curso Antiguo 1"
  },
  "newCourseNames": {
    "IIND-2025": "Curso Nuevo 1"
  }
}
```
