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
- Componente principal que contiene toda la lógica de visualización
- Maneja el estado de:
  - Cursos completados
  - Selecciones de cursos optativos
  - Visibilidad del panel lateral
  - Modal de elección de electivas
- Usa **React Flow** para visualizar el grafo de cursos

#### `CourseNode.tsx`
- Representa un nodo individual de curso en el grafo
- Muestra información del curso (código, nombre, créditos)
- Código de color según estado: completado, desbloqueado, bloqueado, etc.
- Clickeable para ver más detalles

#### `CourseSearch.tsx`
- Buscador en tiempo real de cursos
- Filtra por código o nombre del curso
- Actualiza el grafo cuando se selecciona un curso

#### `SidePanel.tsx`
- Panel lateral que muestra detalles del curso seleccionado
- Opciones para:
  - Marcar curso como completado/no completado
  - Ver créditos y tags
  - Navegar a cursos relacionados

#### `GraphView.tsx`
- Configuración visual de React Flow
- Define cómo se dibuja el grafo
- Maneja layout automático de nodos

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
- Guarda qué cursos ha completado el usuario
- Guarda elecciones de cursos optativos
- Recupera datos cuando el usuario regresa

#### `validate.ts`
Validación de integridad:
- Detecta códigos de curso que no existen
- Identifica ciclos en las dependencias
- Valida estructura de datos

### **Data** (`data/`)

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

La aplicación guarda 2 tipos de datos en `localStorage`:

1. **Cursos Completados**
   - Clave: `completed_courses_[version]`
   - Valor: Array de códigos de cursos

2. **Elecciones de Electivas**
   - Clave: `optional_choices_[version]`
   - Valor: Objeto con decisiones de qué contar como electiva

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
