# Pensu Móvil

Aplicación web interactiva para visualizar y gestionar el plan de estudios universitario con arrastrar y soltar, validación de prerrequisitos, y seguimiento de progreso.

## Características

- **Selector de Plan**: Cambia entre diferentes versiones del plan de estudios
- **Arrastrar y Soltar (Drag & Drop)**: Reordena cursos dentro de un semestre o muévelos entre semestres
- **Validación de Prerrequisitos**: No permite mover cursos a semestres anteriores a sus requisitos previos
- **Seguimiento de Progreso**: Marca cursos completados, visualiza créditos acumulados y estado de cada curso
- **Homologaciones**: Gestiona cursos adicionales del plan nuevo que pueden equivaler a cursos completados
- **Cursos Optativos**: Selecciona entre opciones de cursos (CLE, Electivas Profesionales)
- **Panel de Información**: Visualiza estadísticas de progreso, instrucciones y opciones de homologación
- **Diseño Responsive**: Funciona perfectamente en PC, tablet y celular
- **Persistencia Local**: Tu progreso se guarda automáticamente en el navegador
- **Sin Backend**: Todos los datos se cargan localmente desde JSON

## Stack Técnico

- **Next.js 16** (App Router)
- **TypeScript**
- **Tailwind CSS v4**
- **@dnd-kit**: Drag and drop profesional
- **React 19**

## Instalación y Ejecución

### 1. Instalar dependencias

```bash
npm install
```

### 2. Ejecutar servidor de desarrollo

```bash
npm run dev
```

La app estará disponible en [http://localhost:3000](http://localhost:3000).

### 3. Build para producción

```bash
npm run build
npm start
```

### 4. Desplegar a GitHub Pages

### Desplegar a GitHub Pages

```bash
npm run deploy
```

## Estructura de Carpetas

```
.
├── app/
│   ├── globals.css              # Estilos globales
│   ├── layout.tsx               # Layout raíz
│   └── page.tsx                 # Página principal
├── components/
│   ├── CourseMap.tsx            # Mapa de cursos con React Flow
│   ├── CourseNode.tsx           # Nodo individual del grafo
│   ├── CourseSearch.tsx         # Búsqueda de cursos
│   ├── CurriculumSelector.tsx   # Selector de plan de estudios
│   ├── GraphView.tsx            # Vista del grafo
│   ├── OptionalCourseModal.tsx  # Modal para cursos optativos
│   └── SidePanel.tsx            # Panel lateral con detalles
├── data/
│   ├── courses-2025.json        # Plan de estudios 2025
│   └── courses-old.json         # Plan de estudios anterior
├── lib/
│   ├── curriculum.ts            # Gestión de versiones del plan
│   ├── graph.ts                 # Lógica de grafos (BFS, índices)
│   ├── storage.ts               # Persistencia local (progreso)
│   ├── types.ts                 # Tipos TypeScript
│   └── validate.ts              # Validación de datos
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── next.config.mjs
└── README.md
```

## Cómo Usar

### Pasos Básicos

1. **Selecciona tu pensum**
   - Elige entre "Pensum Antiguo" o "Pensum 2025"
   - Se mostrarán todos los cursos organizados por semestres
   
2. **Marca cursos como completados**
   - Haz clic en un curso **disponible (azul)** para marcarlo como completado
   - Los cursos en **gris** están bloqueados porque aún necesitas completar sus prerrequisitos
   - Los cursos en **verde** ya están completados
   
3. **Reorganiza tu plan de estudios**
   - **Arrastra cursos dentro de un semestre** para reordenarlos
   - **Arrastra entre semestres** para mover un curso a otra ubicación
   - ⚠️ **Restricción de prerrequisitos**: No puedes mover un curso a un semestre anterior al de sus cursos requisitos
   - Los cursos CBU, CLE, ELEC y EP pueden moverse libremente
   
4. **Panel de Información**
   - Haz clic en el botón "Info" para ver:
     - Créditos completados vs totales
     - Cantidad de cursos completados, disponibles y bloqueados
     - Instrucciones de uso
     - Botón "Restablecer orden" para volver al layout original
   
5. **Homologaciones**
   - **Panel izquierdo (Cursos Adicionales)**:
     - Marca cursos que ya completaste fuera del plan actual
     - Homologalos para que cuenten en tu progreso
   - **Materias Homologables del Pensum**:
     - Cursos del nuevo plan que pueden equivaler a cursos completados
     - Expande para ver más detalles
   
6. **Cursos Optativos**
   - Los cursos con **?** son opcionales
   - Si seleccionas múltiples opciones del mismo grupo, elige cómo contarlos (CLE o Electiva)

### Significado de Colores

- 🟢 **Verde**: Curso completado
- 🔵 **Azul**: Disponible para tomar (prerrequisitos listos)
- ⚪ **Gris**: Bloqueado (faltan prerrequisitos)
- 🟡 **Amarillo**: Electiva completada

### Controles

- **Arrastra**: Arrastra el ícono ⋮ en cada curso para reorganizar
- **Info**: Muestra/oculta el panel de información
- **Pensum**: Vuelve al selector inicial
- **Limpiar todos**: Borra tu progreso y reinicia

## Estructura de Datos

Cada curso tiene el siguiente formato:

```json
{
  "code": "ISIS1105",
  "name": "Elementos de Programación",
  "credits": 4,
  "prereq": [],
  "coreq": [],
  "optional": false
}
```

## Almacenamiento Local

La aplicación guarda automáticamente:
- Cursos marcados como completados
- Selecciones de cursos optativos
- Progreso general en el navegador

## Tecnologías Principales

- **Next.js 16**: Framework React con App Router
- **React 19**: UI interactiva
- **TypeScript**: Type safety
- **Tailwind CSS v4**: Estilos
- **React Flow**: Visualización de grafos interactivos
- **LocalStorage API**: Persistencia de datos

## Licencia

Código abierto para fines educativos.
=======
# pensuMovil_v1
>>>>>>> e335a32d6282eed6768c83e13d13b0eef1680bb6
