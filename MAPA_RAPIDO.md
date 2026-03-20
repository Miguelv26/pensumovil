# 🗂️ MAPA RÁPIDO - PENSUMOVIL ESTRUCTURA

**Usa este documento como referencia rápida mientras haces cambios.**

---

## CARPETAS Y SU PROPÓSITO

```
PREREQP/
│
├── app/                          [NEXT.JS ROUTES]
│   ├── page.tsx                 → Home: facultades selector
│   ├── [faculty]/               → DINÁMICO: career selector
│   ├── [faculty]/[career]/      → DINÁMICO: view selector
│   ├── [faculty]/[career]/[view]/ → DINÁMICO: main app
│   │   └── page.tsx             → Carga dataset, renders PensumShell
│   ├── antiguo/, nuevo/, homologaciones/ → LEGACY REDIRECTS (eliminar)
│   └── pensumovil/              → LEGACY HOME (eliminar)
│
├── components/                   [REACT UI - Client Side]
│   ├── PensumShell.tsx          → Router: coursemap vs homologations
│   ├── CourseMap.tsx            → Main app: drag-drop, completion tracking
│   ├── CourseNode.tsx           → Individual course card
│   ├── OptionalCourseModal.tsx  → Dialog: how to count optional course
│   ├── HomologationModal.tsx    → Dialog: map new→old course
│   ├── ReverseHomologationModal.tsx → Dialog: reverse mapping
│   ├── ElectivasInfoModal.tsx   → Info display
│   ├── HomologationsCoursesModal.tsx → Old courses not in plan
│   ├── HomologationsViewer.tsx  → Read-only homologations view
│   ├── ThemeToggle.tsx          → Dark/light mode toggle
│   └── help/
│       ├── HelpPanelIsis2025.tsx → Help for 2025 pensum
│       └── HelpPanelIsisOld.tsx → Help for old pensum
│
├── lib/                          [BUSINESS LOGIC - Utils]
│   ├── types.ts                 → TypeScript definitions (Course, Indexes, etc.)
│   ├── catalog.ts               → Load faculty/career/view metadata
│   ├── curriculum.ts            → Get course dataset by faculty/career/file
│   ├── dataRegistry.ts          ⚠️ HARDCODED: isis2025, isisOld, isisHomolo
│   ├── graph.ts                 → Graph traversal (prerequisites, dependents)
│   ├── homologations.ts         ⚠️ HARDCODED: ISIS-3XXX rules
│   ├── storage.ts               → localStorage helpers (completed, optional, homologations)
│   ├── useCourseLayout.ts       → Hook: semester layout state (drag-drop)
│   ├── viewRegistry.ts          → Resolve view ID → file mapping
│   └── themeContext.tsx         → Dark/light mode provider
│
├── data/faculties/              [STATIC JSON DATA]
│   ├── index.json               → Metadata: faculty→career→view structure
│   └── ingenieria/isis/
│       ├── courses-isis-2025.json       → 2025 curriculum (new) ✨
│       ├── courses-isis-old.json        → Pre-2025 curriculum (old) 📦
│       └── homologations-isis.json      → Mappings: new↔old 🔀
│
├── public/                       [Static assets]
├── Scripts/                      [Build helpers]
│
├── AUDITORIA_ARQUITECTURA.md    → THIS AUDIT (detailed analysis)
├── GUIA_INTERVENCIONES.md       → Refactoring roadmap (step by step)
├── RESUMEN_EJECUTIVO.md         → Executive summary (results)
├── HARDCODES.md                 → [TO CREATE] Documentation of hardcodes
│
├── package.json, tsconfig.json, tailwind.config.ts, etc.
└── README.md

---

## FLUJO DE DATOS (SIMPLIFICADO)

```
USER VISITS /ingenieria/isis/nuevo
    ↓
    app/[faculty]/[career]/[view]/page.tsx
    ├─ params: { faculty: "ingenieria", career: "isis", view: "nuevo" }
    ├─ resolveView() → { kind: "coursemap", file: "courses-isis-2025.json" }
    ├─ getCoursesDataset() → getCoursesFiles["ingenieria/isis/courses-isis-2025.json"]
    │  └─ dataRegistry.ts → isis2025 (imported)
    ├─ getHomologationsDataset() → isisHomologations (imported)
    └─ <PensumShell dataset={courses} homologationsData={homolo} storageKey="ingenieria-isis-nuevo" />
        ↓
        const isNewCurriculum = "ingenieria-isis-nuevo".includes("nuevo") // ⚠️ STRING CHECK
        ↓
        <CourseMap /> + <HelpPanelIsis2025 />
            ├─ buildIndexes(courses) → Map<code, Course>, Map<prereq, dependents>
            ├─ getCompletedCourses("ingenieria-isis-nuevo") → localStorage read
            ├─ renderSemesters() → N columns × M cards
            │  └─ DndContext: drag-drop enabled
            ├─ calculateCourseStatuses() → completed|unlocked|locked
            └─ Modals: optional courses, homologations, help
```

---

## DONDE ESTÁ LA LÓGICA (Por Feature)

### Prerequisites Validation
- **Cálculo**: `graph.ts` → `buildIndexes()` + `calculateCourseStatuses()`
- **Usada en**: `CourseMap.tsx` → renderiza curso como "locked" si no all prereqs done
- **Storage**: Completados en `localStorage` vía `storage.ts`

### Homologations
- **Metadata**: `homologations-isis.json` → `newToOld`, `oldToNew` mappings
- **Loaded by**: `homologations.ts` → `getHomologationsDataset()`
- **Rules**: Credit calculation hardcoded en `calculateHomologationCredits()` ⚠️
- **Usada en**: `HomologationModal.tsx`, `CourseNode.tsx`
- **Storage**: Mappings in `localStorage` vía `storage.ts`

### Optional Courses
- **Definition**: `course.isOptional = true` en JSON
- **UI**: `OptionalCourseModal.tsx` → pregunta cómo contar (regular/electiva/cle)
- **Storage**: `localStorage["prereq-radar-optional-choices-{key}"]`
- **Usado en**: `CourseMap.tsx` para renderizar badges

### Drag & Drop
- **Framework**: `@dnd-kit/*` (sortable, core, utilities)
- **State**: `useCourseLayout()` hook → semester layout en `localStorage`
- **Validation**: Prerequisite check on drag END
- **Persistence**: `persistLayout()` en localStorage

### Semestres Personalizados
- **Crear**: Button "+" en UI → nuevo semester (autoincrement)
- **Reordenar**: ◀ ▶ buttons para mover empty semesters
- **Eliminar**: Auto-delete cuando vacío
- **Intersemestrales**: Toggle button per semester
- **Storage**: Saved in `useCourseLayout.ts` state

### Dark Mode
- **Provider**: `themeContext.tsx` → `<ThemeProvider>`
- **Toggle**: `ThemeToggle.tsx` component
- **Detection**: `MutationObserver` on `root.classList`
- **CSS Variables**: Defined per component (CourseNode, CourseMap, etc.)
- **Scope**: Global context, available en toda la app

---

## IDENTIFICADORES CLAVE (Hardcoded o Semi-Hardcoded)

### View IDs (Convenciones)
```
view.id = "nuevo"            → ISIS 2025 pensum
view.id = "antiguo"          → ISIS Pre-2025 pensum
view.id = "homologaciones"   → Homologations viewer
```

### Storage Keys (Patrón)
```
"ingenieria-isis-nuevo"
"ingenieria-isis-antiguo"
"ingenieria-isis-homologaciones"

Pattern: "{faculty}-{career}-{view}"
```

### Course Code Patterns (Detected)
```
ISIS-2XXX, ISIS-3XXX          → ISIS courses
ELEC-PROF, ELEC-CIEN, ELEC-   → Electives
CLE-1, CLE-2, ...             → Core Latin American
ESCR-, MATE-, FISI-           → Other areas
```

### Special Tags (From JSON)
```
course.tags: ["Programación y Software", "Fundamentos de Ingeniería", ...]
course.optionalGroup: "additional-courses"
```

---

## DEPENDENCIAS ENTRE ARCHIVOS

### Tier 1: Data Layer
```
data/faculties/index.json
↓
lib/catalog.ts              getFaculties, getCareer, getCareerViews
↓
lib/dataRegistry.ts         coursesFiles, homologationsFiles (HARDCODED!)
     ↓ ↓
lib/curriculum.ts           getCoursesDataset()
lib/homologations.ts        getHomologationsDataset()
```

### Tier 2: Business Logic
```
lib/types.ts                ← Used everywhere

lib/graph.ts
├→ buildIndexes(courses)
└→ calculateCourseStatuses(completed, indexes)

lib/storage.ts
├→ getCompletedCourses()
├→ toggleCourseCompletion()
├→ getOptionalChoices()
├→ getHomologations()
└→ etc.

lib/useCourseLayout.ts      ← Hook for layout state
```

### Tier 3: UI Layer
```
components/PensumShell.tsx           ← Router logic
├→ CourseMap.tsx                     ← Main container
│  ├→ SemesterColumn (N times)
│  │  └→ CourseNode (M times)
│  ├→ OptionalCourseModal
│  ├→ HomologationModal
│  ├→ ElectivasInfoModal
│  └→ ProgressTracker
└→ HomologationsViewer.tsx
```

### Tier 4: Router
```
app/page.tsx                         └→ Home
app/[faculty]/page.tsx               └→ Career selector
app/[faculty]/[career]/page.tsx      └→ View selector
app/[faculty]/[career]/[view]/page.tsx → Main app
```

---

## RIESGOS POR ARCHIVO

| Archivo | Riesgo | Si lo toques, verifica: |
|---------|--------|------------------------|
| **types.ts** | 🟢 LOW | Compilation solo, es safe |
| **dataRegistry.ts** | 🔴 CRITICAL | Build no fallar, dataset cargar |
| **homologations.ts** | 🔴 CRITICAL | Homologations aparecen, credits correctos |
| **graph.ts** | 🟢 LOW | Prerequisitos bloqueen cursos |
| **storage.ts** | 🟡 MEDIUM | localStorage persista, no corrupta datos |
| **CourseMap.tsx** | 🟠 HIGH | Drag-drop, completion, dark mode |
| **PensumShell.tsx** | 🟠 HIGH | Help panels muestren correcto |
| **useCourseLayout.ts** | 🟠 HIGH | Semesters persistan, layout valid |

---

## CHECKLIST: CUANDO CAMBIAS X

### ¿Cambias un Course JSON?
- [ ] Code único? (no duplicado)
- [ ] Prerequisites válidos? (existen en dataset)
- [ ] Credits > 0?
- [ ] Semester en rango válido? (1-12 o null)
- [ ] Si optionalGroup, metadata completa?
- [ ] Build sin errores
- [ ] Visualiza en /ingenieria/isis/{nuevo|antiguo}

### ¿Cambias un Homologation?
- [ ] Bilateral? (newToOld AND oldToNew)
- [ ] Cursos existen en ambos datasets?
- [ ] Course names actualizado (oldCourseNames)?
- [ ] Build sin errores
- [ ] Homologations viewer muestra mappings
- [ ] Credit calculation correcta

### ¿Cambias Help Panel?
- [ ] Actualizar vistaID en registry (cuando haya)
- [ ] CSS variables para dark mode
- [ ] Não quebra responsive design
- [ ] Test en mobile (mobile-first!)

### ¿Cambias Storage Key Pattern?
- [ ] ⚠️ CUIDADO: localStorage existente se pierde
- [ ] Todos los archivos que usan storage key actualizado
- [ ] Migration logic para datos existentes?

### ¿Cambias Dark Mode?
- [ ] CSS variables en todos los componentes
- [ ] Test en light AND dark
- [ ] Theme detector (classList observer) funciona
- [ ] localStorage persist theme choice?

---

## BÚSQUEDAS RÁPIDAS (grep)

```bash
# Ver todos los imports de faculties
grep -r "ingenieria/isis" lib/ components/ app/

# Ver todos los hardcodes ISIS-3XXX
grep -r "ISIS-3" lib/

# Ver todos los storageKey.includes
grep -r "includes.*nuevo" components/

# Ver todos los optional courses
grep -r "isOptional" --include="*.json"

# Ver todos los localStorage accesses
grep -r "localStorage.getItem\|localStorage.setItem" lib/
```

---

## REGLA DE ORO

> **"Si necesitas escribir string de hard-code en componente, es señal que falta abstracción."**

Preguntar:
- ¿Esto debería venir de JSON?
- ¿Esto debería venir de props?
- ¿Existe ya una constante/helper?
- ¿Otros archivos hacen lo mismo?

---

## MATRIZ RÁPIDA: QUÉ TOCA QUÉ

```
                    build | runtime | storage | visual
types.ts                ✓      ✓        -        -
graph.ts                ✓      ✓        -        -
context.tsx             ✓      ✓        -        ✓
storage.ts              ✓      ✓        ✓        -
CourseMap.tsx           ✓      ✓        ✓        ✓
CourseNode.tsx          -      ✓        -        ✓
Modals.tsx              -      ✓        ✓        ✓
help/*.tsx              -      ✓        -        ✓
dataRegistry.ts         ✓      ✓        -        -
homologations.ts        ✓      ✓        -        -
catalog.ts              ✓      ✓        -        -
useCourseLayout.ts      ✓      ✓        ✓        ✓
```

---

## URLS GENERADAS AUTOMÁTICAMENTE

```
generateStaticParams() generan:

/ 
/ingenieria
/ingenieria/isis
/ingenieria/isis/nuevo
/ingenieria/isis/antiguo
/ingenieria/isis/homologaciones

Próxima facultad automatically se agrega si actualizas:
- data/faculties/index.json
- Archivos JSON en carpeta nueva
- lib/dataRegistry.ts (imports)
```

---

## TIMELINE DESARROLLO

```
Hoy (Auditoría): ✅ COMPLETA
    ↓
Semana 1-2 (PHASE 1: Cleanup): 3-5h
    - Eliminar legacy routes
    - Crear HARDCODES.md
    - Documentar con TODO comments
    ↓
Semana 2-3 (PHASE 2: Refactoring): 4-6h
    - Help Panel Registry
    - Sacar imports directos
    - Consolidar logic
    ↓
Semana 3-4 (PHASE 3: Components): 4-6h
    - Dividir CourseMap
    - creditCalculator.ts
    - Testing exhaustivo
    ↓
Semana 4 (PHASE 4: Docs): 1-2h
    - CONTRIBUTING.md
    - ARCHITECTURE.md
    - README updates

TOTAL: 10-15 horas / 4 semanas
```

---

## SALVAVIDAS (Cuando algo se rompe)

| Error | Probable Causa | Fix |
|-------|---|---|
| `Module not found: dataRegistry` | Import path incorrecto | Revisar import en componente |
| `Cannot read property 'newToOld'` | homologationsData undefined | Validar que se carga en [view]/page |
| `Dataset no registrado: X` | Archivo no en dataRegistry | Agregar import + entry en coursesFiles |
| `courses is undefined` | Dataset no llegó a props | Verificar PensumShell props |
| `Dark mode styles missing` | CSS variable no definida | Agregar en CourseNode, etc. |
| `Drag-drop no funciona` | DndContext props incorrecto | Revisar SemesterColumn droppable setup |
| `localStorage corrupta` | Versión schema cambió | Clear localStorage (LAYOUT_VERSION check) |

---

## NEXT: USA ESTOS DOCUMENTOS

1. **Empezar PHASE 1**: Lee `GUIA_INTERVENCIONES.md` PHASE 1
2. **Preguntas durante dev**: Consulta este MAPA_RAPIDO.md
3. **Entender architectural**: Lee `AUDITORIA_ARQUITECTURA.md`
4. **Reportar al team**: Comparte `RESUMEN_EJECUTIVO.md`

---

**Versión**: 1.0 | **Fecha**: 2026-03-19 | **Status**: ✅ Ready to Use

