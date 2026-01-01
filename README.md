# Pensu Móvil

Aplicación web interactiva para visualizar y gestionar el plan de estudios universitario con arrastrar y soltar, validación de prerrequisitos, y seguimiento de progreso.

## Características

- **Selector de Plan**: Cambia entre diferentes versiones del plan de estudios
- **Arrastrar y Soltar (Drag & Drop)**: Reordena cursos dentro de un semestre o muévelos entre semestres
- **Validación de Prerrequisitos**: No permite mover cursos a semestres anteriores a sus requisitos previos
- **Seguimiento de Progreso**: Marca cursos completados, visualiza créditos acumulados y estado de cada curso
- **Checkbox por Semestre**: Marca o desmarca todos los cursos de un semestre al instante con un solo click
- **Panel de Créditos Flotante**: Panel colapsable en la esquina inferior izquierda que siempre muestra tu progreso
- **Homologaciones**: Modal en pantalla completa para gestionar cursos adicionales y equivalencias
- **Dudas sobre Electivas**: Acceso rápido a información oficial sobre CLE y electivas profesionales
- **Cursos Optativos**: Selecciona entre opciones de cursos (CLE, Electivas Profesionales)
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
   
4. **Panel de Créditos Flotante**
   - Panel en la esquina inferior izquierda que muestra:
     - Créditos completados vs totales con barra de progreso
     - Se puede colapsar/expandir con el botón X
     - Cuando está colapsado, muestra solo el número de créditos
   
5. **Homologaciones**
   - **Botón "Homologaciones"** en la barra superior abre un modal con:
     - Cursos Adicionales: Marca cursos completados fuera del plan actual
     - Materias Homologables: Solo en pensum antiguo, para equivalencias con el plan 2025
     - Vista en pantalla completa con fondo transparente para mejor visualización
   
6. **Dudas sobre Electivas**
   - **Botón "Dudas sobre electivas"** en la barra superior
   - Información oficial sobre CLE y electivas profesionales
   - Enlaces directos a recursos de la universidad

7. **Cursos Optativos**
   - Los cursos con **?** son opcionales (excepto electivas científicas)
   - Si seleccionas múltiples opciones del mismo grupo, elige cómo contarlos (CLE o Electiva)

### Significado de Colores

- 🟢 **Verde**: Curso completado
- 🔵 **Azul**: Disponible para tomar (prerrequisitos listos)
- ⚪ **Gris**: Bloqueado (faltan prerrequisitos)
- 🟡 **Amarillo**: Electiva completada

### Controles

- **Arrastra**: Arrastra el ícono ⋮ en cada curso para reorganizar
- **Pensum**: Vuelve al selector inicial
- **Homologaciones**: Abre modal de homologaciones y cursos adicionales
- **Dudas sobre electivas**: Muestra información sobre CLE y electivas
- **Limpiar todos**: Borra solo los cursos completados
- **Restablecer orden**: Vuelve al layout original del pensum
- **Restablecer todo**: Borra TODOS los datos (cursos, homologaciones, layout)
- **Panel de créditos**: Click en X para colapsar, click en el número para expandir
- **?**: Ayuda flotante en la esquina inferior derecha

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
