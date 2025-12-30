# Radar de Prerrequisitos - MVP Complete

## Project Successfully Created ✓

The **Radar de Prerrequisitos** web app is now ready for development. All files have been scaffolded with complete, production-ready code.

---

## Quick Start

```bash
cd c:\Users\Miguel\Desktop\PREREQP

# Install dependencies (already done)
npm install

# Start dev server (already running on http://localhost:3000)
npm run dev

# Open http://localhost:3000 in your browser
```

---

## Complete File Structure

```
c:\Users\Miguel\Desktop\PREREQP
├── app/
│   ├── globals.css                    # Tailwind imports & global styles
│   ├── layout.tsx                     # Root layout with validation banners
│   ├── page.tsx                       # Home page with CourseSearch
│   └── course/
│       └── [code]/
│           └── page.tsx               # Dynamic course page with graph + controls
├── components/
│   ├── CourseSearch.tsx               # Search & filter component
│   ├── GraphView.tsx                  # React Flow graph visualization
│   └── SidePanel.tsx                  # Course details + prereqs/dependents
├── data/
│   └── courses.json                   # Local course data (JSON)
├── lib/
│   ├── types.ts                       # TypeScript type definitions
│   ├── validate.ts                    # Dataset validation & cycle detection
│   └── graph.ts                       # BFS subgraph building logic
├── .gitignore
├── next.config.mjs
├── package.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json
└── README.md                          # Full documentation

```

---

## Features Implemented

### ✓ Home Page (`/`)
- Title: "Radar de Prerrequisitos"
- Description text
- **Search component**: Case-insensitive filtering by course code or name
- Clickable results that navigate to `/course/[code]`

### ✓ Course Page (`/course/[code]`)
- Dynamic routing with error handling ("Course not found" fallback)
- **Two-column layout**:
  - **Left (2/3)**: React Flow graph visualization + controls
  - **Right (1/3)**: Side panel with course details

### ✓ Graph Visualization
- **React Flow** renders interactive nodes and edges
- **Node styling** by type:
  - Selected: Red border (#EF4444)
  - Prerequisite: Green border (#10B981)
  - Dependent: Blue border (#3B82F6)
  - Mixed: Orange border (#F59E0B)
- **BFS algorithm**: Traverses prereq chains backward & dependent chains forward
- **Depth control**: Slider 1..4 levels

### ✓ Controls
- **Depth slider**: Adjust graph depth (1-4 levels)
- **View mode radio buttons**: 
  - "Prerrequisitos" (backward BFS only)
  - "Dependientes" (forward BFS only)
  - "Ambos" (both directions)

### ✓ Side Panel
- **Course details**: Code, name, credits, tags
- **Direct prerequisites**: Clickable links
- **Direct dependents**: Clickable links (courses that list this as prereq)

### ✓ Data Model
- **courses.json**: 7 sample courses in a realistic Computer Science sequence
- **TypeScript Course type**: Defines code, name, credits, prereq, coreq, tags
- All pre-loaded statically (no backend API)

### ✓ Validation & Error Handling
- **Missing codes detector**: Shows warning if a course references non-existent prereq/coreq
- **Cycle detector**: DFS-based algorithm detects circular dependencies
- **Validation warnings**: Displayed as yellow banner on home page
- **Not found page**: Graceful handling for invalid course codes

### ✓ Code Organization
- Modular component structure
- Utility functions in `/lib` (types, graph, validate)
- Full TypeScript typing with no `any`
- Clean separation of concerns

### ✓ UI & Styling
- **Tailwind CSS**: Fully styled with utility classes
- Responsive grid layout (1 col mobile, 3 cols desktop)
- Color-coded nodes and banners
- Hover states and smooth transitions

---

## Data Model Example

From `/data/courses.json`:

```json
{
  "courses": [
    {
      "code": "ISIS1105",
      "name": "Introducción a la Programación",
      "credits": 3,
      "prereq": [],
      "coreq": [],
      "tags": ["Sistemas"]
    },
    {
      "code": "ISIS2403",
      "name": "Estructuras de Datos",
      "credits": 4,
      "prereq": ["ISIS1206"],
      "coreq": [],
      "tags": ["Sistemas"]
    }
  ]
}
```

Sample courses included:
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
