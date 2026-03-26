# 📖 Ejemplo: Cómo agregar una carrera nueva (Economía)

## Escenario: Agregar Carrera de Economía

Queremos agregar una carrera completamente nueva: **Economía**.
La carrera tendrá:
- ✅ 2 vistas: "Pensum Nuevo 2024" y "Pensum Antiguo"
- ✅ Datasets propios: courses-economia-*.json
- ✅ Rulesets propios: economia-2024, economia-old
- ✅ Help panels: economia-2024-reformed (custom)
- ✅ Homologaciones: vista especial con tabla propia

**Meta**: Agregar carrera con CERO cambios en código lógica (solo configuración + datos).

**Convención de metadata en JSON (actualizada)**:
- Solo los cursos deben incluir `"description"` por materia.
- Valor por defecto inicial por curso: `"No information available."`.

---

## Paso 1: Extender el catálogo (data/faculties/index.json)

**Archivo**: data/faculties/index.json

**ANTES** (ISIS solamente):
```json
{
  "id": "ingenieria",
  "name": "Ingeniería",
  "careers": [
    {
      "id": "isis",
      "name": "Ingeniería de Sistemas",
      "views": [
        {
          "id": "nuevo",
          "label": "Pensum DISC Nuevo (2025 en adelante)",
          "kind": "coursemap",
          "file": "courses-isis-2025.json",
          "ruleset": "isis-2025",
          "helpPanelId": "isis-2025-reformed",
          "counterpartViewId": "antiguo",
          "homologationsViewId": "homologaciones",
          "isReferenceCurriculum": true,
          "referenceCurriculumViewId": "nuevo"
        },
        {
          "id": "antiguo",
          "label": "Pensum Anterior (DISC 2020-2024)",
          "kind": "coursemap",
          "file": "courses-isis-old.json",
          "ruleset": "isis-old",
          "helpPanelId": "isis-old",
          "counterpartViewId": "nuevo"
        },
        // ... etc
      ]
    }
  ]
}
```

**DESPUÉS** (ISIS + Economía):
```json
{
  "id": "ingenieria",
  "name": "Ingeniería",
  "careers": [
    {
      "id": "isis",
      "name": "Ingeniería de Sistemas",
      "views": [
        // ... (existente, sin cambios)
      ]
    },
    // ✨ NUEVA CARRERA
    {
      "id": "economia",
      "name": "Economía",
      "views": [
        {
          "id": "nuevo",
          "label": "Pensum 2024 en adelante (Reforma Curricular)",
          "kind": "coursemap",
          "file": "courses-economia-2024.json",
          "ruleset": "economia-2024",
          "helpPanelId": "economia-2024-reformed",
          "counterpartViewId": "antiguo",
          "homologationsViewId": "homologaciones",
          "isReferenceCurriculum": true,
          "referenceCurriculumViewId": "nuevo"
        },
        {
          "id": "antiguo",
          "label": "Pensum Anterior (2019-2023)",
          "kind": "coursemap",
          "file": "courses-economia-old.json",
          "ruleset": "economia-old",
          "helpPanelId": "economia-old",
          "counterpartViewId": "nuevo"
        },
        {
          "id": "homologaciones",
          "label": "Tabla de Homologaciones",
          "kind": "homologations",
          "file": "homologations-economia.json",
          "helpPanelId": "economia-homologations"
        }
      ]
    }
  ]
}
```

**Cambios específicos**:
```diff
  {
+   "id": "economia",
+   "name": "Economía",
+   "views": [
+     {
+       "id": "nuevo",
+       "label": "Pensum 2024 en adelante (Reforma Curricular)",
+       "kind": "coursemap",
+       "file": "courses-economia-2024.json",
+       "ruleset": "economia-2024",
+       "helpPanelId": "economia-2024-reformed",
+       "counterpartViewId": "antiguo",
+       "homologationsViewId": "homologaciones",
+       "isReferenceCurriculum": true,
+       "referenceCurriculumViewId": "nuevo"
+     },
+     // ... más vistas
+   ]
+ }
```

**Impacto**: 20 líneas de JSON. CERO cambios en TypeScript.

---

## Paso 2: Crear datasets

**Ubicación**: data/ingenieria/economia/

Crear tres archivos (estructura igual a ISIS):

### A) courses-economia-2024.json
```json
{
  "periods": [
    {
      "semesterNum": 1,
      "name": "Semestre 1",
      "courses": [
        {
          "code": "ECO-1100",
          "name": "Introducción a la Economía",
          "credits": 3,
          "isElective": false,
          "prerequisites": []
        },
        {
          "code": "MAT-1201",
          "name": "Cálculo I",
          "credits": 4,
          "isElective": false,
          "prerequisites": []
        }
        // ... más cursos del semestre 1
      ]
    },
    // ... semestres 2-8
  ]
}
```

### B) courses-economia-old.json
```json
{
  "periods": [
    // ... estructura similar, cursos del pensum antiguo
  ]
}
```

### C) homologations-economia.json
```json
{
  "mappings": [
    {
      "oldCode": "ECO-1050",
      "oldName": "Intro a Economía (viejo)",
      "newCode": "ECO-1100",
      "newName": "Introducción a la Economía",
      "creditsOld": 3,
      "creditsNew": 3,
      "validFrom": "2024-01-01"
    }
    // ... más mappings
  ]
}
```

**Impacto**: 3 JSON files. Cero cambios en código.

---

## Paso 3: El sistema automáticamente resuelve

**URL**: `GET /ingenieria/economia/nuevo`

**Sistema resuelve** (sin código adicional):

```typescript
// En app/[faculty]/[career]/[view]/page.tsx

const faculty = 'ingenieria'      // ← del URL
const career = 'economia'         // ← del URL
const view = 'nuevo'              // ← del URL

// 1️⃣ Resolver obtiene la definición del catálogo
const careerDef = resolveCareersCareer('ingenieria', 'economia')
// ✅ Retorna: { id: 'economia', name: 'Economía', views: [...] }

// 2️⃣ Resolver obtiene la vista específica
const viewDef = resolveCatalogView('ingenieria', 'economia', 'nuevo')
// ✅ Retorna:
// {
//   id: 'nuevo',
//   label: 'Pensum 2024 en adelante (Reforma Curricular)',
//   kind: 'coursemap',
//   file: 'courses-economia-2024.json',
//   ruleset: 'economia-2024',
//   helpPanelId: 'economia-2024-reformed',
//   counterpartViewId: 'antiguo',
//   isReferenceCurriculum: true
// }

// 3️⃣ createCurriculumConfig usa el resolver
const curriculumConfig = createCurriculumConfig({
  viewId: 'nuevo',
  storageKey: 'ingenieria-economia-nuevo',
  faculty: 'ingenieria',
  career: 'economia'
})

// Internamente: resolveRuleset() llama resolver
// ✅ resolveCatalogView(...) → viewDef.ruleset = 'economia-2024'
// ✅ Retorna CurriculumConfig { ruleset: 'economia-2024', ... }

// 4️⃣ El help panel asignado se propaga
const helpPanel = viewDef.helpPanelId
// ✅ 'economia-2024-reformed' (requiere componente HelpPanelEconomia2024)

// 5️⃣ La contrapart está en catálogo
const counterpart = viewDef.counterpartViewId
// ✅ 'antiguo' (sin hardcoding)
```

**Flujo completo**:
```
URL: /ingenieria/economia/nuevo
  ↓
app/[faculty]/[career]/[view]/page.tsx
  ├─ faculty='ingenieria', career='economia', view='nuevo'
  ├─ careerDef = resolver.resolveCareersCareer() → { id: 'economia', ... }
  ├─ viewDef = resolver.resolveCatalogView() → { ruleset: 'economia-2024', ... }
  ├─ createCurriculumConfig({ ..., faculty, career })
  │   ├─ resolveRuleset() → resolver.resolveCatalogView() → 'economia-2024'
  │   ├─ resolveCounterpartViewId() → 'antiguo'
  │   └─ ✅ CurriculumConfig { ruleset: 'economia-2024', ... }
  ├─ helpPanelId = 'economia-2024-reformed'
  └─ Renderiza: CourseMapContainer, PensumShell, etc.
      (Idéntico a ISIS, pero con datos de Economía)
```

---

## Paso 4: (Futuro) Agregar Help Panel personalizado

**Opcional**: Si queremos un help panel custom para Economía.

**Archivo previo** (fijo, no cambia per carrera):
```typescript
// components/help/HelpPanelRegistry.tsx (conceptual, nuevo)
export const HelpPanelRegistry = {
  'isis-2025-reformed': HelpPanelIsis2025,
  'isis-old': HelpPanelIsisOld,
  // ← Extensible, agregar aquí
  'economia-2024-reformed': HelpPanelEconomia2024,
  'economia-old': HelpPanelEconomiaOld
}

// En PensumShell.tsx:
const HelpPanel = HelpPanelRegistry[helpPanelId]
return <HelpPanel />
```

**Archivo nuevo** (si queremos custom help):
```typescript
// components/help/HelpPanelEconomia2024.tsx (NEW)
export const HelpPanelEconomia2024 = () => {
  return (
    <div>
      <h2>Ayuda: Pensum Economía 2024</h2>
      <p>Información específica para estudiantes de Economía...</p>
      {/* Custom content for Economía */}
    </div>
  )
}

// components/help/HelpPanelEconomiaOld.tsx (NEW)
export const HelpPanelEconomiaOld = () => {
  return (
    <div>
      <h2>Ayuda: Pensum Economía Anterior</h2>
      <p>Info para estudiantes que cursaron pensum anterior...</p>
    </div>
  )
}
```

**Impacto**: 2 nuevos componentes React (opcional, para UX custom)

---

## Resumen de cambios para agregar Economía

| Layer | Archivo | Tipo | Cambios |
|---|---|---|---|
| **Config** | data/faculties/index.json | JSON | +20 líneas (nueva carrera) |
| **Data** | data/ingenieria/economia/*.json | JSON | +2,000 líneas (3 archivos de cursos) |
| **Logic** | lib/careerCatalogResolver.ts | CODE | **0 cambios** |
| **Logic** | lib/curriculumConfig.ts | CODE | **0 cambios** |
| **Logic** | app/[faculty]/[career]/[view]/page.tsx | CODE | **0 cambios** |
| **UI** | components/help/* | CODE | +2 comps (opcional) |
| **TOTAL** | | | **+20 líneas código, ~2K líneas datos** |

---

## Verificación automática

**Build tras agregar Economía**:
```bash
npm run build

# Output:
# Collecting page data using 11 workers ...
# Ôö£ Generating static pages using 11 workers (22/22) in 812.3ms
#
# Route (app)
# Ôöî Ôùï /
# Ôöé Ôöö /ingenieria/isis/nuevo
# Ôöé Ôöö /ingenieria/isis/antiguo
# ... (ISIS routes)
# Ôöé Ôööô /ingenieria/economia/nuevo       ← NUEVA
# Ôöé Ôööô /ingenieria/economia/antiguo     ← NUEVA
# Ôöé Ôööô /ingenieria/economia/homologaciones  ← NUEVA
# ... (legacy routes)
#
# Compiled successfully! ✅
```

**Rutas creadas automáticamente**:
- ✅ /ingenieria/economia/nuevo
- ✅ /ingenieria/economia/antiguo
- ✅ /ingenieria/economia/homologaciones

(NextJS dynamic routes en base al catálogo)

---

## Y SI algo falla?

### Caso 1: Olvido ruleset en catálogo
```json
{
  "id": "economia",
  "views": [
    {
      "id": "nuevo",
      // "ruleset": "economia-2024"  ← OLVIDADO
    }
  ]
}
```

**Qué pasa**:
```typescript
// careerCatalogResolver.ts
const ruleset = deriveRulesetFromView(view)
// view.ruleset = undefined
// ✅ Retorna default 'isis-old' como fallback
```

**Sistema sigue funcionando** (pero con ruleset incorrecto, error visible).

### Caso 2: Olvido dataset
```json
{
  "id": "economia",
  "views": [
    {
      "id": "nuevo",
      "file": "courses-economia-2024.json"  // Archivo NO existe
    }
  ]
}
```

**Qué pasa**:
```typescript
// En CourseMapContainer o donde se carga el dataset
const courses = require('@/data/ingenieria/economia/courses-economia-2024.json')
// ✅ Build error: "Module not found"
// Error visible en build, no en runtime
```

**Sistema falla en compilación** (bueno, error visible temprano).

### Caso 3: Olvido help panel ID
```json
{
  "id": "economia",
  "views": [
    {
      "id": "nuevo",
      // "helpPanelId": "economia-2024-reformed"  ← OLVIDADO
    }
  ]
}
```

**Qué pasa**:
```typescript
// En PensumShell.tsx
const helpPanelId = def.helpPanelId || 'isis-old'  // Fallback
return <HelpPanel helpPanelId={helpPanelId} />
// ✅ Muestra help panel genérica (isis-old), no crash
```

**Sistema gracefully degrada** (help no es perfecto, pero app funciona).

---

## Escalado: 10 carreras nuevas

**Siguiendo este patrón**:

| Carrera | Config JSON | Data Files | Help Components | Cambios .tsx |
|---|---|---|---|---|
| Economía | +20 líneas | +3 files | +2 components | **0** |
| Ingeniería Industrial | +20 líneas | +3 files | +2 components | **0** |
| Administración | +20 líneas | +3 files | +2 components | **0** |
| ... × 7 más | +140 líneas | +21 files | +14 components | **0** |

**Costo total**: ~170 líneas JSON, 24 archivos datos, código lógica ZERO.

**Si NO tuviéramos resolver**:
- Agregar `if (career === 'economia') ruleset = ...` en 5+ archivos
- Duplicar lógica en componentes
- 10 carreras = 50-100 líneas hardcoded per carrera
- **Total: 500-1000 líneas de cambios de código**

**Mejora con resolver**: -85% complejidad de extensión.

---

## Testing

Para verificar que Economía funciona:

```bash
# Build incluye automaticamente las nuevas rutas
npm run build
# ✅ Si routes se generan, catálogo es válido

# Para testing manual:
npm run dev
# Visita: http://localhost:3000/ingenieria/economia/nuevo
# ✅ Esperas ver cursos de Economía 2024
# ✅ Link "Ver pensum anterior" apunta a /antiguo
# ✅ Help panel muestra economia-2024-reformed (o fallback)
```

---

**Conclusión**: Con PASO 4 (careerCatalogResolver), agregar una carrera es **99% configuración, 1% código**. El ejemplo de Economía sería realizable en 15 minutos: 5 min JSON, 5 min datasets, 5 min help components.
