# 🛠️ GUÍA DE INTERVENCIÓN - ORDEN RECOMENDADO

**Objetivo**: Refactorizar PensuMovil sin romper funcionalidad existente

---

## RECOMENDACIONES POR PRIORITARIO

### 🟢 SEGURO: Sin cambios funcionales

#### 1. Eliminar rutas legacy (30 minutos)
**Qué hacer**:
- [ ] Borrar `app/antiguo/` (entera)
- [ ] Borrar `app/nuevo/` (entera)
- [ ] Borrar `app/homologaciones/` (entera)
- [ ] Borrar `app/pensumovil/` (entera)

**Por qué es seguro**:
- Rutas dinámicas ya cubren todo (`/ingenieria/isis/nuevo`, etc.)
- Nadie debería estar usando `/antiguo` en 2026
- Si hay links old, es mejor 404 que silent redirect

**Verificación**:
```bash
npm run build  # No debería haber errores
npm run dev    # Visita /ingenieria/isis/nuevo y verifica que funciona
```

**Reversibilidad**: Git revert si algo falla

---

#### 2. Crear HARDCODES.md (1 hora)
**Qué hacer**:
```
// En raíz del proyecto, crear HARDCODES.md

# Hardcodes Conocidos en PensuMovil

## 1. dataRegistry.ts - Imports estáticos
- Archivos: `lib/dataRegistry.ts`
- Imports: isis2025, isisOld, isisHomologations
- Cómo agregar: Edit Record<string, CoursesDataset> manualmente
- Riesgo: 🔴 Si cambias path en /data/, breaks

## 2. isNewCurriculum check
- Archivo: `components/PensumShell.tsx`
- Lógica: `storageKey.includes('nuevo')`
- Cómo arreglarlo: Usar Help Panel Registry (pending)

## 3. View homologaciones
- Archivos: app/[view]/page.tsx, index.json
- Hardcode: Vista ID = 'homologaciones'
- Cómo cambiar: Si renombras vista, update en 2 lugares

## 4. ISIS-3XXX credit rules
- Archivo: `lib/homologations.ts > calculateHomologationCredits()`
- Lógica: `oldCourseCode.startsWith('ISIS-3')`
- Cómo cambiar: Mover a JSON config (pending)

## 5. CourseMap imports directos
- Archivo: `components/CourseMap.tsx`
- Imports: `defaultHomologationsData`, `newCurriculumData`
- Cómo arreglarlo: Usar params de prop (pending)
```

**Por qué hacer esto**:
- Documenta qué está hardcodeado
- Facilita code reviews
- Previene que alguien cambie algo sin entender el riesgo

---

#### 3. Marcar TODO comments en código (1 hora)
**Ubicaciones a marcar**:

1. **lib/dataRegistry.ts** (línea ~1):
```typescript
// TODO: lib/dataRegistry.ts - Hardcoded imports
// Este archivo registra datasets de facultades. ACTUALMENTE hardcodeado para ISIS solamente.
// Para agregar otra facultad:
// 1. Agregar import de archivo JSON
// 2. Agregar entry en coursesFiles Record
// 3. Agregar entry en homologationsFiles Record
// PLAN: Convertir a dynamic loader que lea /data/faculties/ automáticamente.
```

2. **lib/homologations.ts** (línea calcHomologationCredits):
```typescript
// TODO: lib/homologations.ts - ISIS-3XXX hardcoded
// Esta lógica es específica para ISIS: electiva profesional que homologa ISIS-3XXX vale 3 créditos.
// PLAN: Mover rules a configuración JSON, data-driven en lugar de code-driven.
```

3. **components/PensumShell.tsx** (línea isNewCurriculum):
```typescript
// TODO: components/PensumShell.tsx - String-based view detection
// Actualmente detecta nuevo pensum via storageKey.includes('nuevo')
// PLAN: Usar Help Panel Registry para type-safe routing.
```

4. **components/CourseMap.tsx** (línea imports):
```typescript
// TODO: components/CourseMap.tsx - Direct imports from /data
// PLAN: Sacar datos de props (ya los recibe), no importar directamente.
```

5. **app/[view]/page.tsx** (línea resolveView homologaciones):
```typescript
// TODO: app/[view]/page.tsx - Hardcoded homologaciones view ID
// PLAN: Hacer generic, permitir que facultad defina qué view es homologaciones (o none).
```

---

### 🟡 REVERSIBLE: Cambios con riesgo bajo

#### 4. Extraer Help Panel Registry (2 horas)
**Qué hacer**:

1. **Crear `lib/helpPanelRegistry.ts`**:
```typescript
import { ReactNode } from 'react'
import HelpPanelIsis2025 from '@/components/help/HelpPanelIsis2025'
import HelpPanelIsisOld from '@/components/help/HelpPanelIsisOld'

export type HelpPanelComponent = (() => ReactNode) | null

const viewToHelpPanel: Record<string, HelpPanelComponent> = {
  'nuevo': HelpPanelIsis2025,
  'antiguo': HelpPanelIsisOld,
  'homologaciones': null,
}

export function getHelpPanel(viewId: string): HelpPanelComponent {
  return viewToHelpPanel[viewId] ?? null
}
```

2. **Actualizar `components/PensumShell.tsx`**:
```typescript
// ANTES:
const isNewCurriculum = storageKey.includes('nuevo')
return <>
  {isNewCurriculum ? <HelpPanelIsis2025 /> : <HelpPanelIsisOld />}
</>

// DESPUÉS:
import { getHelpPanel } from '@/lib/helpPanelRegistry'

const HelpComponent = getHelpPanel(view) // pasar view via prop
const Panel = HelpComponent ? <HelpComponent /> : null
return <>
  <CourseMap ... />
  {Panel}
</>
```

3. **Pasar `view` a PensumShell desde app/[view]/page.tsx**:
```typescript
// En app/[faculty]/[career]/[view]/page.tsx:
return <PensumShell view={view} ... />
```

**Beneficio**:
- Type-safe: Si agregas nueva view, compiler va a exigir entrada en registry
- Escalable: Agregar view + panel es trivial (2 líneas)
- Testeable: Registry es standalone, fácil de unittest

**Riesgo**: 🟢 BAJO - Solo UI, no lógica

**Verificación**:
```bash
npm run dev
# Visita /ingenieria/isis/nuevo → debe mostrar HelpPanelIsis2025
# Visita /ingenieria/isis/antiguo → debe mostrar HelpPanelIsisOld
# Visita /ingenieria/isis/homologaciones → sin help panel
```

---

#### 5. Sacar imports directos de CourseMap (1.5 horas)
**Qué hacer**:

1. **En `components/CourseMap.tsx`, eliminar**:
```typescript
// ELIMINAR estas líneas:
import defaultHomologationsData from '@/data/faculties/ingenieria/isis/homologations-isis.json'
import newCurriculumData from '@/data/faculties/ingenieria/isis/courses-isis-2025.json'
```

2. **Reemplazar referencias**:
```typescript
// ANTES: si (!indexes || !dataset || !storageKey)
// Ahora dataset viene de prop, no de import

// Las únicas referencias son fallbacks, eliminarlas:
// defaultHomologationsData → ya viene en prop homologationsData
// newCurriculumData → ya viene en prop courses (array)
```

3. **Verificar que CourseMap solo usa props**:
```typescript
type CourseMapProps = {
  indexes: Indexes
  storageKey: string
  courses: Course[]
  homologationsData?: Homologations
  onBack?: () => void
}
```

**Beneficio**:
- CourseMap es pure component (entrada = props, salida = JSX)
- No depende de estructura de /data/
- Más testeable (puede mockear props)

**Riesgo**: 🟢 BAJO - Solo reorganización, no lógica

**Verificación**:
```bash
npm run build  # No debería haber import warnings
npm run dev
# Misma funcionalidad, pero props están centralizadas
```

---

#### 6. Consolidar lógica de homologaciones en app/[view]/page.tsx (1 hora)
**Qué hacer**:

**ANTES** (actualmente esparcido):
```typescript
// En app/[view]/page.tsx:
const homologationsDef = resolveView(faculty, career, 'homologaciones');
let homologationsData = undefined;
if (homologationsDef && homologationsDef.kind === 'homologations') {
  homologationsData = getHomologationsDataset(faculty, career, homologationsDef.file);
}

// Esto también está en components/CourseMap.tsx como fallback
```

**DESPUÉS** (crear helper):
```typescript
// lib/viewRegistry.ts agregar función:
export function resolveHomologationsData(
  faculty: string,
  career: string
): Homologations | undefined {
  const def = resolveView(faculty, career, 'homologaciones');
  if (!def || def.kind !== 'homologations') return undefined;
  return getHomologationsDataset(faculty, career, def.file);
}

// Usar en app/[view]/page.tsx:
const homologationsData = resolveHomologationsData(faculty, career);
```

**Beneficio**:
- Una place to change (no esparcido en 2 lugares)
- Nombrado semánticamente: `resolveHomologationsData()` es claro

**Riesgo**: 🟢 BAJO

---

### 🟠 CUIDADO: Cambios que necesitan testing

#### 7. Dividir CourseMap en subcomponentes (4 horas)
**Qué hacer**:

**ANTES**: CourseMap.tsx ≈ 2000+ líneas

**DESPUÉS**:
```typescript
// components/CourseMap.tsx (orchestrator, estilo container)
export default function CourseMap({ ... }: CourseMapProps) {
  const [layout, setLayout] = useState<LayoutState>({})
  const [completed, setCompleted] = useState<Set<string>>(...)
  const [optional, setOptional] = useState<Map<string, OptionalCourseChoice>>({})
  // ... todo el estado aquí
  
  return <DndContext>
    <ProgressTracker completed={completed} courses={courses} />
    <SemesterContainer layout={layout} onLayout={setLayout} courses={courses} />
    <ControlPanel onReset={handleReset} onClear={handleClear} />
    <ModalManager /> {/* Agrega todos los modales */}
  </DndContext>
}

// components/ProgressTracker.tsx (new)
export function ProgressTracker({ completed, courses }: Props) {
  // Muestra barra de créditos, contador de cursos
}

// components/SemesterContainer.tsx (new)
export function SemesterContainer({ layout, onLayout, courses }: Props) {
  // Renderiza SemesterColumn N times
}

// components/ControlPanel.tsx (new)
export function ControlPanel({ onReset, onClear }: Props) {
  // "Reset", "Clear All" buttons
}

// components/ModalManager.tsx (new)
export function ModalManager({ open, onClose, data }: Props) {
  // Renderiza OptionalCourseModal, HomologationModal, etc.
}
```

**Beneficio**:
- Cada componente < 500 líneas (readable)
- Props fluyen clara (data down, events up)
- Testing individual de cada feature

**Riesgo**: 🟠 MEDIO
- Mucho cambio de propiedades
- Necesita testing exhaustivo

**Testing plan**:
```typescript
// Verificar:
1. Drag-drop sigue funcionando
2. Completion markers aparecen
3. Prerequisitos bloquean cursos
4. Homologations aparecen/desaparecen
5. Optional courses dialogs funcionan
6. Dark mode sigue trabajando
7. localStorage persist igual
```

---

#### 8. Crear lib/creditCalculator.ts (2 horas)
**Qué hacer**:

1. **Crear nuevo archivo**:
```typescript
// lib/creditCalculator.ts
import { Course, CourseStatus } from '@/lib/types'

export type CreditSummary = {
  totalCompleted: number
  totalByStatus: Record<CourseStatus, number>
  totalByType: Record<string, number> // "obligatorio", "electiva", etc.
  bySemester: Record<number, number>
}

export function calculateTotalCredits(courses: Course[]): number {
  return courses.reduce((sum, c) => sum + c.credits, 0)
}

export function calculateCreditsBySemester(courses: Course[]): Record<number, number> {
  const result: Record<number, number> = {}
  for (const c of courses) {
    if (c.semester && c.semester > 0) {
      result[c.semester] = (result[c.semester] ?? 0) + c.credits
    }
  }
  return result
}

export function calculateCreditsByStatus(
  courses: Course[],
  statusMap: Map<string, CourseStatus>
): Record<CourseStatus, number> {
  const result: Record<CourseStatus, number> = {
    completed: 0,
    unlocked: 0,
    locked: 0,
    'incomplete-electiva': 0,
  }
  
  for (const course of courses) {
    const status = statusMap.get(course.code) ?? 'locked'
    result[status] = (result[status] ?? 0) + course.credits
  }
  
  return result
}

export function calculateCreditSummary(
  courses: Course[],
  completed: Set<string>,
  statusMap: Map<string, CourseStatus>
): CreditSummary {
  return {
    totalCompleted: courses
      .filter(c => completed.has(c.code))
      .reduce((sum, c) => sum + c.credits, 0),
    totalByStatus: calculateCreditsByStatus(courses, statusMap),
    bySemester: calculateCreditsBySemester(courses),
    totalByType: calculateByType(courses), // TODO: implementar
  }
}
```

2. **Usar en CourseMap.tsx**:
```typescript
// ANTES: Lógica de créditos esparcida en JSX
const semesterCredits = courses
  .filter(c => layout[c.code]?.semester === semester)
  .reduce((sum, c) => sum + c.credits, 0)

// DESPUÉS:
import { calculateCreditsBySemester } from '@/lib/creditCalculator'

const creditsBySem = calculateCreditsBySemester(courses)
const semesterCredits = creditsBySem[semester] ?? 0
```

**Beneficio**:
- Centralizadas reglas de cálculo
- Fácil auditarlas
- Reusable en reports/dashboards

**Riesgo**: 🟢 BAJO - Pure functions, fácil test

---

### 🔴 BLOQUEANTE: Requiere más análisis

#### 9. Refactorizar dataRegistry.ts (6+ horas)
⚠️ **ESTA PARTE REQUIERE DECISIÓN ARQUITECTÓNICA**

**Problema**: Imports estáticos no escalan

**Opción A**: Dynamic File Loading
```typescript
// lib/dataRegistry.ts
export async function loadCoursesDataset(faculty: string, career: string, file: string) {
  const path = `/data/faculties/${faculty}/${career}/${file}`
  const res = await fetch(path)
  return res.json() as CoursesDataset
}
```
**Pro**: Flexible, no editar código para agregar facultad
**Contra**: Async en lugares que ahora son sync (SSG gets complicated)

**Opción B**: Registry Pattern (Current)
```typescript
// Mantener como está, pero crear builder function
interface FacultyDataset {
  courses: CoursesDataset
  homologations: Homologations
}

export function registerFaculty(
  id: string,
  dataset: FacultyDataset
) {
  coursesFiles[id] = dataset.courses
  homologationsFiles[id] = dataset.homologations
}

// En app init:
registerFaculty("ingenieria/isis/courses-isis-2025.json", { ... })
```
**Pro**: Todavía necesita editar código, pero centralizado + type-safe
**Contra**: Sigue siendo manual

**Opción C**: Hybrid (Recomendado)
- Keep current approach (static imports)
- Crear helper function para "next faculty"
- Documentar patrón claro para agregar

```typescript
// lib/dataRegistry.ts
import isis2025 from "@/data/faculties/ingenieria/isis/courses-isis-2025.json"
import isisOld from "@/data/faculties/ingenieria/isis/courses-isis-old.json"
import isisHomolo from "@/data/faculties/ingenieria/isis/homologations-isis.json"

// TO ADD NEW FACULTY:
// 1. Import your files above
// 2. Add entries below
// 3. Update data/faculties/index.json

export const coursesFiles: Record<string, CoursesDataset> = {
  "ingenieria/isis/courses-isis-2025.json": isis2025 as any,
  "ingenieria/isis/courses-isis-old.json": isisOld as any,
  // "ingenieria/industrial/courses-industrial-2025.json": industrial2025,
}

export const homologationsFiles: Record<string, Homologations> = {
  "ingenieria/isis/homologations-isis.json": isisHomolo as any,
  // "ingenieria/industrial/homologations-industrial.json": industrialHomolo,
}
```

**Recomendación**: Opción C por ahora, escalar a Opción B cuando haya > 3 facultades

---

## 📋 CHECKLIST DE IMPLEMENTACIÓN

### FASE 1: Base Cleanup (SAFE) - 2-3 horas
- [ ] Eliminar app/antiguo/, app/nuevo/, app/homologaciones/, app/pensumovil/
- [ ] `npm run build` && `npm run dev` para verificar
- [ ] Crear HARDCODES.md con lista de qué está hardcodeado
- [ ] Agregar TODO comments en código

**Entregable**: Código más limpio, sin rutas muertas

### FASE 2: Refactoring de Registries (REVERSIBLE) - 3-4 horas
- [ ] Extraer Help Panel Registry (lib/helpPanelRegistry.ts)
- [ ] Actualizar PensumShell.tsx para usar registry
- [ ] Eliminar imports directos de CourseMap.tsx
- [ ] Consolidar homologations resolver
- [ ] `npm run build` && test cada ruta

**Entregable**: Componentes más desacoplados, props más claros

### FASE 3: Component Refactoring (CUIDADO) - 4-6 horas
- [ ] Dividir CourseMap en subcomponentes (ProgressTracker, SemesterContainer, ControlPanel, ModalManager)
- [ ] Crear lib/creditCalculator.ts
- [ ] Update imports en subcomponentes
- [ ] Exhaustive testing (drag-drop, completion, home, dark mode)
- [ ] Visual regression testing (layout debe ser idéntico)

**Entregable**: Código más mantenible, mejor structure

### FASE 4: Documentation (KNOWLEDGE) - 1-2 horas
- [ ] CONTRIBUTING.md: "Cómo agregar nueva facultad"
- [ ] ARCHITECTURE.md: Diagrama comentado de flujo
- [ ] TESTING.md: Checklist de qué testear cuando cambias X
- [ ] Revisar README.md, actualizar si es necesario

**Entregable**: Documentación clara para siguientes developers

---

## 🚨 RIESGOS Y MITIGACIONES

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|-------------|--------|-----------|
| Drag-drop se rompe al refactorizar CourseMap | 🟠 MEDIO | 🔴 CRÍTICO | Testing en cada paso, keep git commits pequeños |
| Storage key changes rompen localStorage | 🟡 BAJO | 🔴 CRÍTICO | No tocar storage.ts por ahora |
| Help panels no aparecen | 🟡 BAJO | 🟠 ALTO | Test cada view, todas las rutas dinámicas |
| Homologations dataset no cargan | 🟡 BAJO | 🟠 ALTO | Test en app/[view]/page.tsx |
| Build fallar por imports quebrados | 🟢 MUY BAJO | 🟡 MEDIO | `npm run build` después de cada cambio |

---

## ✅ CRITERIOS DE ÉXITO

Después de cada fase:
1. ✅ Proyecto compila sin errores (`npm run build`)
2. ✅ Todas las rutas funcionan (`/` y dinámicas)
3. ✅ Drag-drop funciona igual (visualmente idéntico)
4. ✅ Completion toggle funciona
5. ✅ Homologations aparecen
6. ✅ Dark mode funciona
7. ✅ localStorage persiste igual
8. ✅ Help panels muestran (2025 y antiguo)
9. ✅ No hay broken links en navbar

---

## 🎯 TIMELINE ESTIMADO

| Fase | Duración | Riesgo | Start | End |
|------|----------|--------|-------|-----|
| 1: Cleanup | 2-3h | 🟢 LOW | Week 1 | Week 1 |
| 2: Registries | 3-4h | 🟡 MED | Week 1-2 | Week 2 |
| 3: Components | 4-6h | 🟠 HIGH | Week 2-3 | Week 3-4 |
| 4: Docs | 1-2h | 🟢 LOW | Week 4 | Week 4 |

**TOTAL**: 10-15 horas de desarrollo + testing

---

## 📞 CONSULTAS ANTES DE INICIAR

Antes de empezar FASE 1, responder:
1. ¿Hay otras facultades planeadas además de ISIS?
2. ¿El pensum va a cambiar cada semestre (ej: 2025-2, 2026-1)?
3. ¿Las rules de homologación son estáticas o pueden cambiar?
4. ¿El storage (localStorage) debe persistir más de una sesión?
5. ¿Hay tests e2e o unit tests que deba mantener compatible?

