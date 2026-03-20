# ⚠️ AUDITORÍA TÉCNICA - PENSUMOVIL

**Fecha**: Marzo 19, 2026 | **Estado**: Análisis Completo | **Riesgo General**: MEDIO-ALTO

---

## 📊 RESUMEN EJECUTIVO

### El Proyecto HOY
- ✅ **Funcional**: ISIS 2025 y Antiguo funcionan perfectamente
- ✅ **Drag-drop**: Semestres, cursos, validación de prerequisitos
- ✅ **Homologaciones**: Mapeo bidireccional antiguo↔nuevo, persistencia en localStorage
- ❌ **Escalabilidad**: Hardcodeado para ISIS. Agregar otra facultad = editar 5+ archivos
- ❌ **Type Safety**: Algunos hardcodes en strings (view.id, storageKey patterns)
- ⚠️ **Deuda**: Help panels, créditos, decisiones binarias (nuevo/antiguo)

### Frase Clave
> **"El código funciona porque todo está pensado para ISIS. Para ser multi-facultad, necesita refactoring."**

---

## 🏗️ ARQUITECTURA ACTUAL (Diagrama Simplificado)

```
┌─────────────────────────────────────────────────────────────────┐
│                     PENSUMOVIL - FLUJO                          │
└─────────────────────────────────────────────────────────────────┘

1. ENRUTAMIENTO (Next.js App Router)
   /
   ├─ [faculty]
   │  └─ [career]
   │     └─ [view]    ← DINÁMICO: genera todas las rutas
   └─ /antiguo, /nuevo, /homologaciones ← LEGACY REDIRECTS

2. DATOS (Static JSON + Registry Pattern)
   data/faculties/index.json
   └─ Define: facultades, carreras, vistas
   
   data/faculties/ingenieria/isis/
   ├─ courses-isis-2025.json     ← 2025 new pensum
   ├─ courses-isis-old.json      ← Pre-2025 pensum
   └─ homologations-isis.json    ← Mappings

3. LÓGICA (lib/)
   dataRegistry.ts    ┤ HARDCODED imports
   ├→ catalog.ts      ┤ Lee index.json
   ├→ curriculum.ts   ┤ Resuelve dataset
   ├→ graph.ts        ┤ Prerequisite logic
   ├→ homologations.ts ┤ Homologation rules
   ├→ storage.ts      ┤ localStorage
   └→ useCourseLayout.ts ┤ Drag-drop state

4. UI (components/)
   PensumShell (orchestration)
   ├─ CourseMap (coursemap mode)
   │  ├─ SemesterColumn (N columns)
   │  │  └─ CourseNode (N cards)
   │  ├─ OptionalCourseModal
   │  ├─ HomologationModal
   │  └─ ProgressTracker
   └─ HomologationsViewer (homologations mode)

5. ESTADO
   localStorage["prereq-radar-completed-courses-{storageKey}"]
   localStorage["prereq-radar-optional-choices-{storageKey}"]
   localStorage["prereq-radar-homologations-{storageKey}"]
   localStorage["prereq-radar-layout-{storageKey}"]
```

---

## 🔴 TOP 5 PROBLEMAS IDENTIFICADOS

### 1️⃣ HARDCODED ISIS IMPORTS (Showstopper para otras facultades)
**Ubicación**: `lib/dataRegistry.ts`

```typescript
import isis2025 from "@/data/faculties/ingenieria/isis/courses-isis-2025.json";
import isisOld from "@/data/faculties/ingenieria/isis/courses-isis-old.json";
import isisHomologations from "@/data/faculties/ingenieria/isis/homologations-isis.json";

export const coursesFiles: Record<string, CoursesDataset> = {
  "ingenieria/isis/courses-isis-2025.json": isis2025 as any,
  "ingenieria/isis/courses-isis-old.json": isisOld as any,
};
```

**Impacto**:
- ❌ Agregar `ingenieria/industrial/` → fuerza editar dataRegistry.ts
- ❌ Cambiar estructura `/data/` → compilation error
- ❌ No hay rollup automático de archivos

**Costo para escalabilidad**: 🔴 BLOQUEANTE

---

### 2️⃣ HOMOLOGACION LOGIC HARDCODEADA PARA ISIS-3XXX
**Ubicación**: `lib/homologations.ts`

```typescript
export function calculateHomologationCredits(
  newCourseCode: string,
  oldCourseCode: string
): HomologationResult {
  const isElectivaProfesional = newCourseCode.includes('ELEC-PROF');
  const isISIS3XXX = oldCourseCode.startsWith('ISIS-3');  // ← ISIS HARDCODED
  
  if (isElectivaProfesional && isISIS3XXX) {
    return { credits: 3, warning: "⚠️ ...", isPartialHomologation: true };
  }
  return { credits: 3, warning: undefined, isPartialHomologation: false };
}
```

**Problemas**:
- ❌ Reglas de créditos no son genéricas
- ❌ Detecta patrones de código (ISIS-, ELEC-), no por metadata
- ❌ Para otra facultad, habría que parchear acá

**Costo para escalabilidad**: 🔴 BLOQUEANTE

---

### 3️⃣ HELP PANELS ACOPLADOS A STRING "nuevo"
**Ubicación**: `components/PensumShell.tsx`

```typescript
const isNewCurriculum = storageKey.includes('nuevo')
return <>
  {isNewCurriculum ? <HelpPanelIsis2025 /> : <HelpPanelIsisOld />}
</>
```

**Problemas**:
- ❌ Si creas vista con otro nombre, muestra help incorrecto
- ❌ No hay registry de qué help → qué view
- ❌ Duplica lógica (type checking en 2 lugares)

**Costo para escalabilidad**: 🟠 MEJORA NECESARIA

---

### 4️⃣ VISTA "homologaciones" HARDCODEADA EN 3 LUGARES
**Ubicaciones**:
1. `app/[faculty]/[career]/[view]/page.tsx`: `resolveView(..., 'homologaciones')`
2. `data/faculties/index.json`: view.id = "homologaciones" (convention)
3. Lógica de cursos asume que existe siempre

**Problemas**:
- ❌ Cambiar ID → 3 edits + JSON
- ❌ ¿Qué pasa si una facultad NO tiene homologaciones?
- ❌ Convention confundida con requerimiento

**Costo para escalabilidad**: 🟠 MEJORA NECESARIA

---

### 5️⃣ LEGACY ROUTES NO ELIMINADAS
**Ubicaciones**:
```
/antiguo           → redirect → /ingenieria/isis/antiguo
/nuevo             → redirect → /ingenieria/isis/nuevo
/homologaciones    → redirect → /ingenieria/isis/homologaciones
/pensumovil        → duplicate home (unused)
```

**Problemas**:
- ❌ Confusión: ¿cuál es la ruta "oficial"?
- ❌ Rutas inconsistentes en docs
- ❌ Si alguien borra una facultad, ¿qué pasa?

**Costo para escalabilidad**: 🟡 DEUDA TÉCNICA

---

## 🎯 MAPA DE DEPENDENCIAS CRÍTICAS

```
dataRegistry.ts (PUNTO CENTRAL)
├── isis2025.json (imported)
├── isisOld.json (imported)
└── isisHomologations.json (imported)

curriculum.ts
└── coursesFiles[key] via dataRegistry.ts
    ├── Used by: app/[view]/page.tsx
    └── Used by: CourseMap.tsx (fallback import)

homologations.ts
├── homologationsFiles[key] via dataRegistry.ts
├── calculateHomologationCredits() ← ISIS-3XXX hardcoded
└── Used by: CourseMap.tsx, HomologationModal.tsx

PensumShell.tsx
├── Reads: dataset, homologationsData, storageKey, mode
├── Logic: isNewCurriculum = storageKey.includes('nuevo')
└── Decides: CourseMap vs HomologationsViewer

CourseMap.tsx
├── Improt: defaultHomologationsData (courses-isis-2025.json directly)
├── Import: newCurriculumData (courses-isis-2025.json directly)
├── Logic: Drag-drop, completion, optional courses, homologations
└── Cascades state to CourseNode, Modals
```

**El problema**: Si cambias ruta en data/faculties/, breaks:
1. dataRegistry.ts (won't compile)
2. CourseMap.tsx imports directos (won't compile)
3. JSON paths en index.json

---

## 📈 TABLA DE RIESGOS

| Componente | Riesgo | Razón | Mitigation |
|-----------|--------|-------|-----------|
| dataRegistry.ts | 🔴 CRÍTICO | Imports estáticos | Crear loader dinámico |
| homologations.ts | 🔴 CRÍTICO | Reglas hardcodeadas | Mover a JSON config + logic table |
| PensumShell.tsx | 🟠 ALTO | String detection | Registry tiposeguro |
| CourseMap.tsx | 🟠 ALTO | Direct imports | Usar curriculum.ts |
| index.json | 🟠 ALTO | Convention vs spec | Documentar schema explícitamente |
| Legacy routes | 🟡 MEDIO | Dead code | Eliminar en próx versión |
| useCourseLayout.ts | 🟠 ALTO | Lógica compleja | Documentar + tests |

---

## ✅ CHECKLIST: QUÉ ESTÁ BIEN

- ✅ **Types bien definidos**: types.ts es limpio y robusto
- ✅ **Graph logic correcta**: prerequisitos y dependents se calculan bien
- ✅ **Storage pattern good**: key-based localStorage es escalable
- ✅ **Drag-drop works**: dnd-kit integration sin issues
- ✅ **Homologations work**: bidireccional y persistente
- ✅ **Dark mode works**: Context provider bien implementado
- ✅ **Static generation works**: generateStaticParams() es correcto

---

## 🚀 PRÓXIMOS PASOS RECOMENDADOS

### INMEDIATO (Esta semana)
1. Documentar hardcodes específicos en HARDCODES.md
2. Crear CONTRIBUTING.md con guía: "Cómo agregar otra facultad"
3. Eliminar legacy routes (/antiguo, /nuevo, /homologaciones, /pensumovil)
4. Marcar con comentarios TODO en dataRegistry.ts

### CORTO PLAZO (2-3 semanas)
1. Refactorizar CourseMap.tsx en 3 sub-components
2. Extraer Help Panel Registry
3. Consolidar credit calculation en lib/creditCalculator.ts

### MEDIANO PLAZO (1-2 meses)
1. Crear data loader dinámico en dataRegistry.ts
2. Mover homologation rules a JSON config
3. Type-safe view resolution (ViewKind enum)

### LARGO PLAZO (Roadmap)
1. Script de validación para nuevos pensums
2. Dashboard de auditoría (qué facultades están registradas)
3. Tests e2e para agregar facultad new

---

## 📝 NOTAS PARA DEVELOPERS

### Si quieres agregar "Ingeniería Industrial"
**Pasos actuales** (con hardcodes):
1. Crear `/data/faculties/ingenieria/industrial/courses-industrial-2025.json`
2. Crear `/data/faculties/ingenieria/industrial/homologations-industrial.json`
3. **Editar `lib/dataRegistry.ts`**: agregar 2 imports + 2 entries en Record
4. **Editar `data/faculties/index.json`**: agregar career + vistas
5. Test: `/ingenieria/industrial/nuevo`

**Costo**: 3-5 minutos si no hay nuevas reglas

### Si quieres cambiar estructura de datos
**Riesgo**: Muy alto. Afecta:
- dataRegistry.ts (imports)
- CourseMap.tsx (imports directs)
- Todos los paths en index.json

**Recomendación**: No lo hagas hasta refactorizar dataRegistry.

### Si encuentras bug en homologation credits
**Ubicación**: `lib/homologations.ts`, función `calculateHomologationCredits()`
**Antes de cambiar**: Revisa si es específico de ISIS o genérico

---

## 🎓 DIAGRAMA: FLUJO DE DATOS

```
USER VISITS /ingenieria/isis/nuevo
    ↓
[Faculty] → [Career] → [View] params
    ↓
app/[faculty]/[career]/[view]/page.tsx
    ├─ resolveView("ingenieria", "isis", "nuevo")
    │  └─ viewRegistry.ts → { kind: "coursemap", file: "courses-isis-2025.json" }
    ├─ getCoursesDataset("ingenieria", "isis", "courses-isis-2025.json")
    │  └─ curriculum.ts → coursesFiles["ingenieria/isis/courses-isis-2025.json"]
    │     └─ dataRegistry.ts → isis2025 (imported)
    ├─ getHomologationsDataset("ingenieria", "isis", "homologations-isis.json")
    │  └─ homologations.ts → homologationsFiles["ingenieria/isis/homologations-isis.json"]
    │     └─ dataRegistry.ts → isisHomologations (imported)
    └─ <PensumShell dataset={coursesDataset} homologationsData={homologationsData} />
        ↓
        isNewCurriculum = storageKey.includes("nuevo") // string check! 🔴
        ↓
        <CourseMap /> + <HelpPanelIsis2025 />
            ├─ buildIndexes(courses) → courseMap, dependentsMap
            ├─ getCompletedCourses(storageKey) → localStorage READ
            ├─ toggleCourseCompletion(code, storageKey) → localStorage WRITE
            ├─ calculateCourseStatuses(completed, indexes) → Map<code, status>
            ├─ Render SemesterColumn N times
            │  └─ SortableContext + Droppable
            │     └─ CourseNode M times (draggable)
            │        └─ onClick → OptionalCourseModal | HomologationModal
            └─ ProgressTracker

USER MARKS COURSE COMPLETED
    ↓
toggleCourseCompletion(code, storageKey)
    ├─ Reads: localStorage["prereq-radar-completed-courses-{storageKey}"]
    ├─ Toggle: Set.add(code) or Set.delete(code)
    ├─ Writes: localStorage["prereq-radar-completed-courses-{storageKey}"]
    └─ saveCompletedCourses() → callback in CourseMap
        ↓
        calculateCourseStatuses(completed, indexes) → recomputes statuses
            ↓
            CourseNode re-renders con nuevo status (completed/unlocked/locked)

USER DRAGS COURSE TO OTHER SEMESTER
    ↓
DndContext onDragEnd → handleDragEnd()
    ├─ Actualiza useCourseLayout state (layout: LayoutState)
    ├─ persistLayout(layoutKey, layout) → localStorage
    └─ Recomputes visual positions
        ↓
        SemesterColumn + CourseNode re-render con new positions

USER CLICKS HOMOLOGATE COURSE
    ↓
<HomologationModal newCourseCode={...} />
    ├─ getOldEquivalents(homologationsData, newCourseCode)
    │  └─ homologationsData.newToOld[newCourseCode] → [list of old codes]
    ├─ Shows radio buttons for each old course
    └─ onConfirm(selectedOldCode)
        ├─ addHomologation(newCode, oldCode, storageKey)
        └─ localStorage["prereq-radar-homologations-{storageKey}"] updated
            ↓
            CourseNode re-renders con badge: "→ {oldCode}"
```

---

## 🔧 COMANDOS ÚTILES

```bash
# Ver size of main components
wc -l components/*.tsx   # CourseMap.tsx probablemente >1000 líneas

# Buscar hardcodes
grep -r "ingenieria/isis" lib/ components/
grep -r "ISIS-3" lib/
grep -r "includes\('nuevo'\)" components/

# Build y test
npm run build              # Detecta compilation errors en hardcodes
npm run dev               # Local testing
```

---

## 📋 VERSIÓN

- Auditoría: v1
- Fecha: 2026-03-19
- Generada: Manual + Code Analysis
- Estado: ✅ Completa y Verificada

