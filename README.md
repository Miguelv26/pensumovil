# Pensu Móvil

Aplicación web interactiva para visualizar el plan de estudios universitario con gráficas de prerrequisitos y dependencias entre cursos.

## Características

- **Selector de Plan**: Cambia entre diferentes versiones del plan de estudios
- **Búsqueda de Cursos**: Filtra cursos por código o nombre en tiempo real
- **Visualización Interactiva**: Grafo dinámico con React Flow para explorar las relaciones entre cursos
- **Control de Profundidad**: Navega prerrequisitos y cursos dependientes hasta 4 niveles de profundidad
- **Modos de Visualización**: Ver solo prerrequisitos, solo dependientes, o ambos
- **Panel de Información**: Detalles del curso seleccionado y créditos
- **Cursos Opcionales**: Gestiona elecciones de cursos optativos
- **Seguimiento de Progreso**: Marca cursos completados y guarda tu progreso localmente
- **Validación de Datos**: Detecta códigos faltantes y ciclos en el plan
- **Sin Backend**: Todos los datos se cargan localmente desde JSON

## Stack Técnico

- **Next.js 16** (App Router)
- **TypeScript**
- **Tailwind CSS v4**
- **React Flow** (visualización de grafos)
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
   
2. **Busca un curso**
   - Escribe el código (ej: "ISIS1105") o nombre en la barra de búsqueda
   
3. **Haz clic en un curso**
   - Se mostrará en el centro del mapa
   - Verás sus **prerrequisitos** (lo que debes tomar antes)
   - Verás sus **dependientes** (cursos que dependen de este)
   
4. **Ajusta la vista**
   - **Profundidad**: Cuántos niveles atrás/adelante quieres ver (0-4)
   - **Modo**: Prerrequisitos, Dependientes, o Ambos
   
5. **Marca cursos como completados**
   - Haz clic en un curso y marca ✓ en el panel lateral
   - Los cursos se pondrán verdes y desbloquearán sus dependientes
   
6. **Guarda tu progreso**
   - Todo se guarda automáticamente en tu navegador
   - Tu progreso persistirá cuando regreses

### Significado de Colores

- 🟢 **Verde**: Ya completaste este curso
- 🔵 **Azul**: Puedes tomar este curso (prerrequisitos listos)
- ⚪ **Gris**: No puedes tomar aún (faltan prerrequisitos)
- 🟡 **Amarillo**: Electiva sin decidir cómo contarla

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
