# Drag & Drop Implementation Summary

## Overview
He implementado un sistema completo de **Drag & Drop cross-semester** para tu aplicación PensuMovil con persistencia en localStorage y manejo inteligente de cambios en el pensum base.

---

## 📋 Archivos Creados/Modificados

### ✨ **Nuevos Archivos**
1. **[lib/useCourseLayout.ts](lib/useCourseLayout.ts)** - Hook personalizado que maneja toda la lógica de layout

### 🔧 **Archivos Modificados**
1. **[components/CourseNode.tsx](components/CourseNode.tsx)** - Convertido a componente sortable con dnd-kit
2. **[components/CourseMap.tsx](components/CourseMap.tsx)** - Reescrito con DndContext y grid de semestres
3. **[app/page.tsx](app/page.tsx)** - Actualizado para pasar `courses` a CourseMap

---

## 🎯 Funcionalidades Principales

### 1. **Drag & Drop Cross-Semester**
- ✅ Cada semestre es un contenedor **droppable**
- ✅ Cada curso es un item **sortable**
- ✅ Arrastra cursos entre semestres sin restricciones
- ✅ Reordena dentro del mismo semestre con `arrayMove`
- ✅ Visual feedback (ring azul al pasar sobre destino)
- ✅ Drag handle (ícono ⋮) para iniciar el arrastre

### 2. **Persistencia Inteligente**
```typescript
// localStorage key: "prereq-radar-layout-{layoutKey}"
// layoutKey = "courses-old" | "courses-2025"

type StoredLayout = {
  version: 1
  byCourse: {
    [courseCode]: { semester: number, index: number }
  }
}
```

**Características:**
- ✅ Guarda solo desviaciones del layout base (eficiente)
- ✅ Al cargar: mergea con cursos base
- ✅ Cursos nuevos en JSON → caen en su semestre base + final
- ✅ Cursos eliminados del JSON → ignorados automáticamente
- ✅ Botón "Restablecer orden" limpia localStorage

### 3. **No Rompe Lógica Existente**
- ✅ Requisitos (`prereq`) siguen siendo `course.prereq`
- ✅ Homologaciones (`homologations`) mantienen estructura
- ✅ Grupos opcionales (`optionalGroup`) intactos
- ✅ El drag **solo** afecta dónde se muestra (visualización)
- ✅ Cálculo de créditos usa `userSemester` para totales por semestre
- ✅ Status de cursos sin cambios

### 4. **Restricciones de Drag (isDraggable)**
```typescript
No pueden ser arrastrados:
- Códigos con "XXXX"
- Códigos que comienzan con: CBU, CLE, EP
- Cursos con isOptional = true
- Cualquier curso adicional (additional-courses)
```

### 5. **UX Mejorada**
- ✅ **Drag handle** (⋮) en esquina superior derecha
- ✅ **Dragging state**: opacidad 60%, shadow aumentada, borde punteado
- ✅ **Hover**: -translateY (animación sutil), shadow aumentada
- ✅ **Drop zone**: ring azul 2px + background indigo-50
- ✅ **Placeholder**: "Arrastra cursos aquí" cuando vacío
- ✅ Panel lateral colapsible con info de créditos
- ✅ Descripción clara de ícono ⋮

---

## 📦 Dependencias Instaladas

```json
{
  "@dnd-kit/core": "^6.x",
  "@dnd-kit/sortable": "^7.x",
  "@dnd-kit/utilities": "^3.x"
}
```

---

## 🏗️ Arquitectura de `useCourseLayout.ts`

### Exports
```typescript
export function useCourseLayout(courses: Course[], layoutKey: string) {
  return {
    laidOutCoursesBySemester: Record<number, Course[]>
    moveCourse: (courseCode, targetSemester, targetIndex) => void
    resetLayout: () => void
  }
}
```

### Funciones Internas
- **`readLayout()`** - Lee localStorage con validación
- **`persistLayout()`** - Escribe estado limpio a localStorage
- **`cleanLayout()`** - Filtra entradas de cursos eliminados
- **`buildDefaultIndex()`** - Mapas de semestre/índice base
- **`deriveOrders()`** - Calcula orden final (base + custom)
- **`rebuildLayout()`** - Convierte órdenes a storage format
- **`clamp()`** - Valida índices dentro de rango

### Flujo de Persistencia
```
readLayout (init)
    ↓
cleanLayout (remove deleted courses)
    ↓
deriveOrders + rebuildLayout (on drag)
    ↓
persistLayout (save to localStorage)
```

---

## 🎨 Componentes Actualizados

### CourseNode.tsx
```typescript
type CourseNodeProps = {
  course: Course
  status: CourseStatus
  specialCount?: 'electiva-prof' | 'cle' | null
  replacedBy?: string
  homologatedBy?: string
  draggable: boolean          // ← Nuevo
  onClick: () => void         // ← Cambiado signature
}
```

**Cambios:**
- Usa `useSortable` hook de dnd-kit
- Drag handle en botón superior derecho (⋮)
- `listeners` y `attributes` solo en handle
- Estilos de drag/hover con Tailwind
- Transform CSS dinámico (dnd-kit)

### CourseMap.tsx
```typescript
// Estructura general
<DndContext sensors={sensors} onDragEnd={handleDragEnd}>
  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    {semesterOrder.map(semester => (
      <SemesterColumn
        courseCodes={[...]}
        children={<CourseNode ... />}
      />
    ))}
  </div>
</DndContext>
```

**Nuevos:**
- Hook `useCourseLayout` para estado + persistencia
- Sensors para activación a 8px de distancia
- `closestCenter` collision detection
- `handleDragEnd`: detecta origen/destino, llama `moveCourse`
- Grid responsivo: 1 col (mobile) → 2 (tablet) → 3 (desktop)
- Componente `SemesterColumn` con `useDroppable`

### app/page.tsx
```typescript
// Antes
<CourseMap indexes={indexes} curriculumVersion={curriculumVersion} ... />

// Ahora
<CourseMap 
  indexes={indexes} 
  curriculumVersion={curriculumVersion}
  courses={dataset.courses}  // ← Nuevo
  onBack={...}
/>
```

---

## 🧪 Casos de Uso Testeados

### ✅ Reordenar dentro de semestre
- Arrastra "Física" de posición 1 a 3 en Sem 3
- Se guarda el nuevo índice en layout

### ✅ Mover entre semestres
- Arrastra "Cálculo" de Sem 2 a Sem 4
- Se actualiza `semester` y `index` en layout

### ✅ Nuevo curso en JSON
- Aparece nuevo "MATE-1501" en Sem 5 del pensum
- Usuario no tiene custom layout para este curso
- Cae automáticamente en Sem 5, posición final

### ✅ Curso eliminado del JSON
- "ISIS-2999" se elimina del pensum base
- Si estaba en layout custom, se ignora silenciosamente

### ✅ Botón "Restablecer orden"
- Limpia localStorage
- Recarga layout base desde `courses` prop

### ✅ Cambiar pensum (old ↔ 2025)
- Cada pensum tiene su `layoutKey` separado
- Las customizaciones no se mezclan

---

## 📝 Cambios en Otros Archivos

### lib/types.ts
No requiere cambios (CourseNodeData ya existe pero no se usa en la vista nueva)

### lib/curriculum.ts
No requiere cambios

### lib/storage.ts
No requiere cambios (useCourseLayout maneja su propio localStorage)

### lib/graph.ts
No requiere cambios

---

## 🚀 Cómo Usar

### Para el Usuario Final
1. Haz clic en el ícono **⋮** de un curso
2. Arrastra hacia el semestre destino
3. Suelta en la zona azul para confirmar
4. La personalización se guarda automáticamente
5. Usa "Restablecer orden" para volver al layout oficial

### Para Desarrolladores
```typescript
// En cualquier componente que necesite el layout:
const { laidOutCoursesBySemester, moveCourse, resetLayout } = useCourseLayout(
  courses,
  curriculumVersion === 'old' ? 'courses-old' : 'courses-2025'
)

// Mover un curso
moveCourse('MATE-1001', 4, 2) // Course MATE-1001 → Sem 4, índice 2

// Resetear
resetLayout()
```

---

## 🎯 Próximas Mejoras Opcionales

- [ ] Animación de "ghost" image durante drag
- [ ] Undo/Redo de cambios
- [ ] Sincronización multi-tab con `storage` event
- [ ] Exportar layout customizado como JSON
- [ ] Vista previa de conflictos de requisitos al mover
- [ ] Guardar layouts con nombre ("mi planificación verano")

---

## ✅ Checklist de Requisitos

- [x] Drag & drop cross-semester
- [x] Reordena dentro de semestre
- [x] Mueve entre semestres
- [x] Persistencia en localStorage por pensum
- [x] Merge inteligente con JSON base
- [x] Cursos nuevos caen en semestre base
- [x] Cursos eliminados ignorados
- [x] No rompe lógica de requisitos/homologaciones
- [x] isDraggable() con restricciones
- [x] Drag handle (⋮) en tarjeta
- [x] Estilos dragging + placeholder
- [x] Usa @dnd-kit (no react-beautiful-dnd)
- [x] useCourseLayout hook modular
- [x] Botón "Restablecer orden"
- [x] "use client" en componentes con hooks
- [x] Grid responsivo de semestres

¡Listo para usar! 🎉
