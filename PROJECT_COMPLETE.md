# PensuMovil - Aplicación Completa y Funcional

## ✅ Proyecto Completado

La aplicación **PensuMovil** está completamente funcional con todas las características implementadas y lista para usar.

---

## 🚀 Inicio Rápido

```bash
cd c:\Users\Miguel\Desktop\PREREQP

# Instalar dependencias (ya completado)
npm install

# Iniciar servidor de desarrollo
npm run dev

# Abre http://localhost:3000 en tu navegador
```

---

## 📁 Estructura de Carpetas

```
c:\Users\Miguel\Desktop\PREREQP
├── app/
│   ├── globals.css                    # Estilos globales Tailwind CSS
│   ├── layout.tsx                     # Layout raíz de la aplicación
│   └── page.tsx                       # Página principal (selector de pensum)
├── components/
│   ├── CourseMap.tsx                  # ⭐ Componente principal con drag & drop
│   ├── CourseNode.tsx                 # Tarjeta de curso draggable
│   ├── CourseSearch.tsx               # Buscador de cursos
│   ├── CurriculumSelector.tsx         # Selector de pensum
│   ├── HomologationModal.tsx          # Modal de homologación
│   ├── OptionalCourseModal.tsx        # Modal de cursos optativos
│   └── ...más componentes
├── data/
│   ├── courses-2025.json              # Plan 2025
│   ├── courses-old.json               # Plan anterior
│   └── homologations.json             # Equivalencias
├── lib/
│   ├── types.ts                       # Tipos TypeScript
│   ├── curriculum.ts                  # Gestión de versiones
│   ├── graph.ts                       # Lógica de grafo
│   ├── storage.ts                     # Persistencia localStorage
│   ├── validate.ts                    # Validación de datos
│   └── useCourseLayout.ts             # ⭐ Hook para drag & drop (NUEVO)
├── __tests__/
│   └── homologations.test.ts          # Tests
├── README.md                          # Documentación completa
├── HOW_IT_WORKS.md                    # Arquitectura detallada
├── GUIA_RAPIDA.md                     # ⭐ Guía de usuario (NUEVO)
├── package.json
├── tsconfig.json
└── tailwind.config.ts
---

## ✨ Características Implementadas

### ✅ Selector de Pensum
- Interfaz inicial para seleccionar entre pensum antiguo y 2025
- Carga automática de datos del plan seleccionado

### ✅ Mapa Interactivo de Semestres
- Visualización clara de semestres en orden vertical
- Cada semestre muestra los cursos en fila horizontal
- Indicador de créditos por semestre
- Header con información de semestre

### ✅ Drag & Drop (Arrastrar y Soltar)
- **Arrastra cursos** dentro del mismo semestre para reordenarlos
- **Arrastra entre semestres** para mover un curso
- Validación inteligente de prerrequisitos
- Visualización de zonas drop activas
- Feedback visual durante el arrastre

### ✅ Validación de Prerrequisitos
- No permite mover un curso a un semestre anterior a sus requisitos
- Muestra alerta si se intenta un movimiento inválido
- Cursos especiales (CBU, CLE, ELEC, EP) pueden moverse libremente
- Valida automáticamente al soltar

### ✅ Seguimiento de Progreso
- Marca cursos como completados con un clic
- Barra visual de progreso de créditos
- Contador de cursos completados, disponibles y bloqueados
- Colores intuitivos (verde, azul, gris, amarillo)

### ✅ Homologaciones
- **Cursos Adicionales**: Marca cursos completados fuera del plan
- **Materias Homologables**: Gestiona equivalencias entre versiones del pensum
- Modal para confirmar homologaciones
- Mapeo bidireccional de cursos

### ✅ Panel Flotante de Créditos
- **Posición**: Esquina inferior izquierda (siempre visible)
- **Colapsable**: Haz clic en X para mostrar solo el número de créditos
- **Créditos**: Visualización con barra de progreso
- **Animaciones**: Transiciones suaves al colapsar/expandir

### ✅ Modales de Información
- **Modal de Homologaciones**: Pantalla completa con cursos adicionales y materias homologables
- **Modal de Dudas sobre Electivas**: Enlaces oficiales a información sobre CLE y electivas profesionales
- **Backdrop blur**: Efecto de desenfoque para mejor enfoque visual
- **Navegación intuitiva**: Cerrar con X o haciendo clic fuera del modal

### ✅ Barra Superior de Controles
- **"Limpiar todos"**: Desmarca todos los cursos completados
- **"Restablecer orden"**: Vuelve al layout original de semestres
- **"Restablecer todo"**: Reset completo con confirmación (limpia todo: progreso, layout, homologaciones)
- **"Homologaciones"**: Abre modal de gestión de homologaciones
- **"Dudas sobre electivas"**: Abre modal con información oficial sobre electivas

### ✅ Diseño Responsive
- **PC (100% zoom)**: Vista completa con scroll vertical
- **Tablet**: Sidebar a la izquierda con semestres a la derecha
- **Celular**: Sidebar arriba, semestres abajo
- Scroll en ambas direcciones según necesidad

### ✅ Persistencia Local
- localStorage automático de:
  - Cursos completados
  - Layout personalizado
  - Elecciones de optativos
  - Homologaciones
- Sin pérdida de datos al cerrar navegador

### ✅ Validación de Datos
- Detecta cursos sin requisitos válidos
- Identifica ciclos en las dependencias
- Valida integridad de homologaciones

### ✅ Componentes Reutilizables
- CourseNode: Tarjeta draggable de curso
- SemesterColumn: Contenedor de semestre
- OptionalCourseModal: Modal para elección de electivas
- HomologationModal: Modal para homologaciones

---

## 📊 Modelo de Datos

Ejemplo de estructura en `/data/courses-2025.json`:

```json
{
  "courses": [
    {
      "code": "ISIS1105",
      "name": "Introducción a la Programación",
      "credits": 3,
      "semester": 1,
      "prereq": [],
      "coreq": [],
      "tags": ["Sistemas"],
      "optionalGroup": "regular"
    },
    {
      "code": "ISIS2403",
      "name": "Estructuras de Datos",
      "credits": 4,
      "semester": 2,
      "prereq": ["ISIS1105"],
      "coreq": [],
      "tags": ["Sistemas"],
      "optionalGroup": "regular"
    }
  ]
}
```

Cursos incluidos:
- ISIS1105 → ISIS1206 → ISIS2403 → ISIS2603
- ISIS2403 → ISIS3301, ISIS3710
- ISIS3710 → ISIS4822

---

## TypeScript Types

**Core types** (in `/lib/types.ts`):

```typescript
type Course = {
  code: string
  name: string
  credits: number
  prereq: string[]           // prerequisite codes
  coreq: string[]           // corequisite codes
  tags: string[]
}

type ViewMode = 'Prereqs' | 'Dependents' | 'Both'
type NodeKind = 'selected' | 'prereq' | 'dependent' | 'mixed'

type Indexes = {
  courseMap: Map<string, Course>
  dependentsMap: Map<string, string[]>
}

type Subgraph = {
  nodes: Array<{ id: string; kind: NodeKind }>
  edges: Array<{ id: string; source: string; target: string }>
  layers: Map<string, number>
}
```

---

## Graph Logic (BFS)

**Algorithm in `/lib/graph.ts`:**

1. **buildIndexes(courses)**
   - Creates `courseMap`: O(1) course lookups
   - Creates `dependentsMap`: reverse index for finding dependents

2. **buildSubgraph(startCode, indexes, mode, depth)**
   - BFS backward through prereq chain (if mode includes "Prereqs")
   - BFS forward through dependentsMap (if mode includes "Dependents")
   - Returns only nodes/edges within discovered subgraph
   - Assigns layer indices for visual positioning

3. **Validation**
   - `validateDataset()`: Detects missing codes and cycles
   - DFS-based cycle detection with color marking (white/gray/black)

---

## Validation Example

If `courses.json` contains:
```json
{ "code": "ISIS9999", "prereq": ["ISIS_NONEXISTENT"] }
```

**Result**: Yellow warning banner shows:
```
Códigos faltantes en prereq/coreq: ISIS_NONEXISTENT
```

---

## npm Scripts

```bash
npm run dev         # Start dev server (http://localhost:3000)
npm run build       # Production build
npm start           # Start production server
npm run type-check  # Run TypeScript type checking
npm run lint        # Run ESLint
```

---

## How to Add a Course

1. Open `/data/courses.json`
2. Add to the `courses` array:

```json
{
  "code": "ISIS4999",
  "name": "Advanced Topics",
  "credits": 3,
  "prereq": ["ISIS3710"],
  "coreq": [],
  "tags": ["Sistemas", "Advanced"]
}
```

3. Save file
4. Refresh browser (hot reload should pick it up)

---

## Browser Features

- **Pan & Zoom**: React Flow built-in controls (top-left of graph)
- **Node Labels**: "CODE\nName" format (two lines)
- **Interactive Links**: Click prerequisite/dependent names to navigate
- **Responsive**: Adapts from mobile (1 col) to desktop (3 cols)

---

## Performance Notes

- All data loaded statically (no server queries)
- Subgraph built on-demand in browser
- BFS is O(V+E) where V=courses, E=prereq edges
- React Flow handles pan/zoom efficiently
- No external API calls

---

## What's Production-Ready

✓ Full TypeScript compilation  
✓ Tailwind CSS configured  
✓ ESLint/Next.js best practices  
✓ Error boundaries (not found page)  
✓ Responsive design  
✓ Validation on startup  
✓ No console warnings  

---

## Next Steps (Optional Enhancements)

- Add export-to-image functionality
- CSV/Excel import for courses
- Search history
- Advanced filtering (by credits, tags)
- Study plan simulator
- Deploy to Vercel

---

## Development Server Status

✅ **Now running on http://localhost:3000**

The dev server is watching for file changes. Edit any file and the page will refresh automatically.

---

**Built with**: Next.js 14 + TypeScript + Tailwind + React Flow
**Ready for**: Development, testing, and production deployment
