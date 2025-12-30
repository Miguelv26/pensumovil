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
   - Se mostrarán todos los cursos en la pantalla en orden de semestres
   
2. **Haz clic en un curso disponible**
   - Los cursos en **azul** son disponibles (prerrequisitos completados)
   - Los cursos en **gris** están bloqueados (aún necesitas prerrequisitos)
   - Los cursos en **verde** ya están completados
   
3. **Marca un curso como completado**
   - Cuando haces clic en un curso disponible (azul), se marca como completado (verde)
   - Automáticamente se desbloquean los cursos que dependen de él
   - Tu progreso se guarda en el navegador
   
4. **Explora detalles**
   - Panel izquierdo: Muestra resumen de progreso
     - Créditos completados vs totales
     - Cursos completados, disponibles y bloqueados
   - Panel derecho: Información de semestres y créditos por semestre

5. **Cursos optativos**
   - Los cursos opcionales pueden contarse como CLE o Electiva Profesional
   - Si seleccionas 2 cursos del mismo grupo, se abrirá un modal para elegir cómo contarlos
   
6. **Controles adicionales**
   - Botón "Cambiar Pensum": Vuelve al selector inicial
   - Botón "Limpiar todos": Reinicia tu progreso
   - Zoom y pan: Usa el ratón para explorar el mapa

### Significado de Colores

- 🟢 **Verde**: Ya completaste este curso
- 🔵 **Azul**: Puedes tomar este curso (prerrequisitos listos)
- ⚪ **Gris**: No puedes tomar aún (faltan prerrequisitos)
- 🟡 **Amarillo**: Electiva completada (contando como Electiva Profesional)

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
