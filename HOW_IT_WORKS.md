# Cómo Funciona la Aplicación

## Descripción General

**PensuMovil** es una aplicación web interactiva que visualiza los planes de estudio universitarios, mostrando las relaciones de prerrequisitos y dependencias entre cursos de forma clara y visual. Permite a los estudiantes explorar qué cursos necesitan completar antes de tomar otro, y qué cursos pueden tomar después.

## Arquitectura de la Aplicación

### 1. **Estructura de Capas**

La aplicación está organizada en 4 capas principales:

```
┌─────────────────────────────────────┐
│   Interfaz de Usuario (UI)          │ ← Componentes React
├─────────────────────────────────────┤
│   Lógica de Negocio                 │ ← lib/graph.ts, lib/storage.ts
├─────────────────────────────────────┤
│   Datos (JSON)                      │ ← data/courses-*.json
└─────────────────────────────────────┘
```

### 2. **Flujo de Datos Principal**

```
1. Usuario selecciona un pensum (2025 o Antiguo)
   ↓
2. Se carga el archivo JSON correspondiente
   ↓
3. Se construyen índices (búsqueda rápida de cursos)
   ↓
4. Se muestra el mapa visual con React Flow
   ↓
5. Usuario interactúa (busca, selecciona, marca completados)
   ↓
6. Los datos se guardan localmente en localStorage
```

## Componentes Principales

### **App Layer** (`app/`)

#### `page.tsx` - Punto de Entrada
- Punto de entrada principal de la aplicación
- Maneja el estado de qué pensum está seleccionado
- Renderiza el selector de pensum o el mapa de cursos

#### `layout.tsx`
- Define la estructura HTML base
- Establece metadatos de la página

### **UI Components** (`components/`)

#### `CurriculumSelector.tsx`
- Muestra los botones para seleccionar entre pensum antiguo y 2025
- Interfaz inicial que ve el usuario

#### `CourseMap.tsx`
- Componente principal que orquesta la aplicación completa
- Maneja estado de:
  - Cursos completados
  - Selecciones de cursos optativos
  - Homologaciones
  - Layout personalizado (posición de cursos en semestres)
  - Estado colapsado del panel de créditos (`creditsCollapsed`)
  - Visibilidad de modales (homologaciones, dudas sobre electivas)
- **Funcionalidad Drag & Drop**:
  - Integra @dnd-kit para arrastrar y soltar
  - Valida movimientos según prerrequisitos
  - Persiste cambios de layout en localStorage
  - Gestiona sensores de ratón y teclado
- **Nuevas características UI**:
  - Panel flotante de créditos (bottom-left, colapsable)
  - Modal de homologaciones (pantalla completa con backdrop blur)
  - Modal de ayuda sobre electivas (con enlaces oficiales)
  - Botones consolidados en barra superior:
    - "Limpiar todos" - Limpia cursos completados
    - "Restablecer orden" - Restaura layout original
    - "Restablecer todo" - Reset completo con confirmación
- Gestiona transiciones entre semestres con validación de prerrequisitos

#### `CourseNode.tsx`
- Representa un curso individual y draggable
- Muestra información compacta: código, nombre, créditos
- Código de color según estado:
  - 🟢 Verde: completado
  - 🔵 Azul: desbloqueado
  - ⚪ Gris: bloqueado
- Ícono ⋮ para arrastrar (drag handle)
- Botones para marcar como completado y ver detalles

#### `SemesterColumn.tsx` (dentro de CourseMap)
- Contenedor para un semestre específico
- Renderiza todos los cursos del semestre
- Zona drop para recibir cursos de otros semestres
- Muestra estado visual cuando se arrastra sobre él (highlight)
- Cuenta y visualiza créditos del semestre

#### `OptionalCourseModal.tsx`
- Modal para gestionar elección de cursos optativos
- Permite elegir cuál curso electivo contar como "Electiva Profesional" o "CLE"

### **Business Logic** (`lib/`)

#### `types.ts`
Define los tipos TypeScript principales:
- `Course` - Estructura de un curso con prereqs, créditos, tags
- `Indexes` - Mapas rápidos para búsqueda
- `CourseStatus` - Estados posibles: completado, desbloqueado, bloqueado
- `Subgraph` - Estructura del grafo visual

#### `graph.ts`
Lógica central del grafo:
- `buildIndexes()` - Crea mapas de búsqueda rápida
- `buildFullGraph()` - Construye el grafo completo de cursos
- `calculateCourseStatuses()` - Determina qué cursos están disponibles según completados
- `getAncestors()` / `getDescendants()` - Encuentra cursos relacionados

#### `curriculum.ts`
Gestión de diferentes versiones del pensum:
- Carga archivos JSON (`courses-2025.json` o `courses-old.json`)
- Define qué pensum está disponible

#### `storage.ts`
Persistencia local (localStorage):
- `readLayout()` / `persistLayout()` - Guarda/restaura posición personalizada de cursos en semestres
- `getCompletedCourses()` / `saveCompletedCourses()` - Guarda cursos marcados como completados
- `getOptionalChoices()` / `saveOptionalChoices()` - Persiste elecciones de electivas
- `getHomologations()` / `addHomologation()` / `removeHomologation()` - Gestiona homologaciones
- Permite deshacer cambios sin perder datos cuando se cierra la sesión

#### `useCourseLayout.ts` (NEW)
Hook personalizado para gestión del layout de cursos:
- `readLayout()` - Carga layout guardado del localStorage
- `persistLayout()` - Guarda layout actual
- `moveCourse()` - Mueve un curso entre semestres con validación
- `canMoveCourse()` - Valida si un movimiento es permitido según prerrequisitos
- `resetLayout()` - Vuelve al layout original del pensum
- Maneja la lógica de drag & drop y persistencia

#### `curriculum.ts`
Gestión de diferentes versiones del pensum:
- Carga archivos JSON (`courses-2025.json` o `courses-old.json`)
- Define qué pensum está disponible
- Mantiene consistencia entre versiones

#### `validate.ts`
Validación de integridad:
- Detecta códigos de curso que no existen
- Identifica ciclos en las dependencias
- Valida estructura de datos
- Verifica homologaciones válidas

#### `courses-2025.json`
Estructura de cursos para el pensum 2025:
```json
{
  "courses": [
    {
      "code": "MI-0001",
      "name": "Cálculo I",
      "credits": 4,
      "prereq": [],
      "coreq": [],
      "tags": ["matemática"],
      "semester": 1
    },
    ...
  ]
}
```

#### `courses-old.json`
Mismo formato pero para pensum anterior a 2025

## Estados de un Curso

Cada curso puede estar en uno de 4 estados visuales:

| Estado | Color | Significado |
|--------|-------|------------|
| **Completed** (Verde) | #D1FAE5 | Ya completaste el curso |
| **Unlocked** (Azul) | #DBEAFE | Todos los prereqs completados, puedes tomarlo |
| **Locked** (Gris) | #F3F4F6 | Te faltan prerrequisitos |
| **Incomplete Electiva** (Amarillo) | #FEF3C7 | Electiva completada contando como Electiva Profesional |

## Modos de Visualización

La aplicación tiene 3 modos para explorar:

1. **Prereqs** - Muestra solo los cursos que debes completar antes
2. **Dependents** - Muestra solo los cursos que dependen de este
3. **Both** - Muestra ambos (árbol completo)

Puedes controlar la **profundidad** (cuántos niveles atrás/adelante mirar): 0 a 4 niveles.

## Datos Persistentes

La aplicación guarda múltiples tipos de datos en `localStorage`:

1. **Cursos Completados**
   - Clave: `completed_courses_[version]`
   - Valor: Array de códigos de cursos

2. **Elecciones de Electivas**
   - Clave: `optional_choices_[version]`
   - Valor: Objeto con decisiones de qué contar como electiva

3. **Layout Personalizado** (NEW)
   - Clave: `prereq-radar-layout-[version]`
   - Valor: Posición personalizada de cursos en semestres
   - Permite arrastrar cursos sin afectar el pensum oficial

4. **Homologaciones** (NEW)
   - Clave: `homologations_[version]`
   - Valor: Mapeo de cursos homologados
   - Permite marcar equivalencias entre cursos antiguos y nuevos

## Funcionalidad Drag & Drop

### Componentes Involucrados
- **CourseMap.tsx**: Orquesta DndContext y maneja drop events
- **CourseNode.tsx**: Componente draggable con useSortable
- **SemesterColumn.tsx**: Zona drop con useDroppable
- **@dnd-kit**: Librería de drag & drop accesible

### Flujo de un Arrastre

1. Usuario presiona el drag handle (⋮) en CourseNode
2. Se inicia drag event
3. Usuario arrastra sobre otro semestre
4. SemesterColumn destino muestra highlight azul
5. Usuario suelta
6. Se valida: `canMoveCourse()` - ¿Se puede mover este curso a este semestre?
7. Si es válido: se actualiza estado y localStorage
8. Si no es válido: alerta y se cancela el movimiento

### Validación de Movimiento

La función `canMoveCourse()` verifica:
- ¿Es este curso CBU, CLE, ELEC o EP? → Puede moverse libremente
- ¿Tiene prerrequisitos? → No puede ir a un semestre anterior al máximo semestre de sus requisitos
- ¿Está completado? → No importa dónde se coloque
- ¿Es un curso del pensum original? → Respeta restricciones

Ejemplo:
```
Curso: Algoritmos (prereq: Programación en Sem 2)
- ✅ Puede ir a Sem 2, 3, 4... (Sem ≥ 3)
- ❌ No puede ir a Sem 1 (violaría el prerrequisito)
```

## Homologaciones

Sistema de mapeo entre cursos de diferentes planes:

1. **Cursos Adicionales**
   - Cursos completados fuera del plan oficial
   - Usuario marca como "completados" para sumar créditos

2. **Materias Homologables**
   - Cursos del plan nuevo que equivalen a cursos antiguos
   - Permite transición suave entre versiones del pensum

## Flujo de Uso General

```
1. Usuario abre app
   ↓
2. Selecciona pensum (2025 o Antiguo)
   ↓
3. Se carga layout guardado del localStorage
   ↓
4. Se muestra mapa visual con cursos en semestres
   ↓
5. Usuario puede:
   - Marcar cursos como completados (click)
   - Arrastrar entre semestres (drag & drop)
   - Gestionar homologaciones (panel lateral)
   - Ver progreso (panel info)
   ↓
6. Cambios se guardan automáticamente en localStorage
   ↓
7. Usuario puede cambiar de pensum o cerrar app sin perder datos
```

## Validación de Datos

Al cargar un pensum, la app verifica:
- ✅ Todos los prerrequisitos existen en la lista de cursos
- ✅ No hay ciclos (Curso A → B → A)
- ✅ Estructura de datos válida (código, nombre, créditos, etc.)

Los errores se muestran en consola con `console.warn()`.

## Ejemplo de Flujo: El Usuario Marca un Curso como Completado

```
1. Usuario hace clic en un curso en el grafo
   ↓
2. Se abre el panel lateral (SidePanel)
   ↓
3. Usuario hace clic en botón "Marcar como completado"
   ↓
4. Se ejecuta toggleCourseCompletion()
   ↓
5. Se actualizan estados de TODOS los cursos (algunos se desbloquean)
   ↓
6. Se guarda en localStorage
   ↓
7. El grafo se re-dibuja con nuevos colores
```

## Tecnologías Clave

| Tecnología | Uso |
|-----------|-----|
| **Next.js 16** | Framework React con server-side rendering |
| **React 19** | Interfaz interactiva |
| **TypeScript** | Tipado estático para seguridad |
| **React Flow / XY Flow** | Visualización de grafos interactivos |
| **Tailwind CSS v4** | Estilos y diseño responsive |
| **localStorage API** | Persistencia de datos en navegador |

## Decisiones de Diseño

### ❌ Sin Backend
- Todos los datos viven en archivos JSON estáticos
- **Ventaja**: Rápido, sin dependencias de servidor
- **Limitación**: Los cursos se cargan al iniciar la app

### 📊 React Flow para Grafos
- Permite visualización interactiva y pan/zoom
- Mejor UX que imágenes estáticas
- Escalable a muchos cursos

### 💾 localStorage para Estado
- Datos persistentes sin servidor
- Privado (cada navegador/dispositivo es independiente)
- Automático sin necesidad de guardar explícitamente

### 🎯 Tipos TypeScript
- Previene bugs en tiempo de compilación
- Auto-completes en el editor
- Documentación en el código

## Cómo Extender la Aplicación

### Agregar un Nuevo Pensum
1. Crear `data/courses-[nombre].json`
2. Agregar caso en `lib/curriculum.ts`
3. Botón en `app/page.tsx`

### Agregar Nueva Feature
1. Agregar lógica en `lib/graph.ts` o nuevo archivo
2. Crear/modificar componentes en `components/`
3. Actualizar tipos en `lib/types.ts`

### Cambiar Colores o Estilos
- Modificar `STATUS_COLORS` en `CourseMap.tsx`
- Tailwind CSS en archivos `.tsx`
- Propiedades en `tailwind.config.ts`

---

**Última actualización**: Diciembre 2025
