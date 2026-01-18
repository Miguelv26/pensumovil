# PensuMovil - Planificador de Cursos Interactivo

Una aplicación web moderna para visualizar, gestionar y reorganizar planes de estudios universitarios con soporte para drag & drop, validación de prerrequisitos, homologaciones y seguimiento de progreso. Por ahora solo está para el Departamento de Ingenería de Sistemas y Computacions (DISC) en la Universidad de Los Andes.

## Características Principales

### Gestión de Planes de Estudio
- Selector de múltiples versiones del plan de estudios
- Carga automática de datos desde JSON
- Visualización clara de semestres y cursos

### Drag & Drop Avanzado (Beta)
- Arrastra cursos dentro de un semestre para reordenarlos
- Mueve cursos entre semestres libremente
- Validación automática de restricciones de prerrequisitos (Beta)
- Persistencia de cambios en localStorage
- Visual feedback durante el arrastre

### Validación de Requisitos (Beta)
- Prerrequisitos: no puedes ubicar un curso antes del máximo semestre de sus prereqs
- Correquisitos: puedes tomarlo al tiempo (mismo semestre) o después; nunca antes
- Cursos especiales (CBU, CLE, ELEC) pueden moverse libremente; EP exige `ISIS-2007`
- Alertas detalladas indican exactamente qué curso bloquea el movimiento
- La validación usa el layout actual (no solo el pensum base)

### Seguimiento de Progreso
- Marca cursos como completados con un clic
- Visualización en tiempo real de créditos completados
- Barra de progreso animada
- Panel flotante colapsable con estadísticas
- Contador de cursos: completados, disponibles, bloqueados

### Homologaciones
- Modal para gestionar cursos adicionales completados fuera del plan
- Equivalencias entre versiones del pensum
- Interfaz intuitiva para mapear cursos
- Confirmación de cambios

### Panel de Control
- Limpiar todos los cursos completados
- Restablecer orden original de semestres
- Reset completo con confirmación
- Modo oscuro/claro automático

### Gestión de Semestres
- Botón "+" para crear semestres manuales; salta de 13 a 14 automáticamente
- Elimina semestres personalizados cuando estén vacíos
- Mueve semestres vacíos con los botones **◀** y **▶** en el encabezado para reordenarlos visualmente

### Intersemestrales
- Haz clic en el título del semestre para marcarlo como "Intersemestral"
- Los intersemestrales tienen un color **esmeralda/teal** distinto al **índigo/azul** normal
- La numeración de semestres **salta** los intersemestrales automáticamente (ej: Sem 1, Intersemestral, Sem 2)
- No afecta la lógica académica: límites de créditos, prerrequisitos y drag & drop funcionan igual
- Tu selección de intersemestrales se guarda automáticamente

### Límites de Créditos
- El límite depende del pensum: **21** para el Pensum 2025 y **25** para el Pensum Antiguo.
- Si alguna propuesta supera el límite, se bloquea e indica qué semestre excede.

### Auto-ordenamiento de dependientes (con confirmación)
- Si mueves un prerrequisito, el sistema puede mover automáticamente los cursos dependientes hacia adelante para respetar el orden.
- Antes de aplicar, se muestra un resumen de cambios para confirmar.

### Diseño solo para PC
- Funciona perfectamente en PC, tablet y celular
- Scroll adaptable según el dispositivo
- Interfaces optimizadas para cada tamaño
- En móviles, botones de control usan símbolos: **↻** (restablecer orden) y **∅** (limpiar todos)

### Persistencia Automática
- Guarda cursos completados
- Mantiene reorganización personalizada
- Preserva selecciones de electivas
- Sincroniza homologaciones

### Tema Oscuro
- Modo oscuro/claro automático según preferencias del sistema
- Transiciones suaves entre temas
- Todos los componentes adaptados al tema

## Inicio Rápido

### Instalación
```bash
# Clonar el repositorio
git clone https://github.com/Miguelv26/pensuMovil.git
cd pensuMovil

# Instalar dependencias
npm install
```

### Ejecución en Desarrollo
```bash
npm run dev
```
Accede a [http://localhost:3000](http://localhost:3000)

### Build para Producción
```bash
npm run build
npm start
```

## Estructura del Proyecto

```
.
├── app/
│   ├── globals.css                        # Estilos globales y configuración de tema
│   ├── layout.tsx                         # Layout raíz de la aplicación
│   ├── page.tsx                           # Menú principal (selección de pensum u homologaciones)
│   ├── antiguo/
│   │   └── page.tsx                       # Vista del pensum antiguo (antes de 2025-2)
│   ├── nuevo/
│   │   └── page.tsx                       # Vista del pensum nuevo (2025-2 en adelante)
│   ├── homologaciones/
│   │   └── page.tsx                       # Vista independiente de homologaciones
│   ├── pensumovil/
│   │   └── [faculty]/
│   │       └── [career]/
│   │           ├── page.tsx               # Vista de carrera específica
│   │           └── [view]/
│   │               └── page.tsx           # Vista detallada de la carrera
│   └── pensumovil/
│       └── [faculty]/
│           └── [career]/
│               └── [view]/
│                   └── page.tsx           # Vista detallada de la carrera (rutas anidadas)
├── components/
│   ├── CourseMap.tsx                 # Componente principal con drag & drop
│   ├── CourseNode.tsx                # Tarjeta de curso draggable
│   ├── ElectivasInfoModal.tsx        # Modal con info de electivas
│   ├── help/
│   │   ├── HelpPanelIsis2025.tsx     # Panel de ayuda para Pensum 2025
│   │   └── HelpPanelIsisOld.tsx      # Panel de ayuda para Pensum Antiguo
│   ├── HomologationModal.tsx         # Modal de homologaciones
│   ├── HomologationsCoursesModal.tsx # Modal de cursos adicionales
│   ├── HomologationsViewer.tsx       # Visor de homologaciones
│   ├── OptionalCourseModal.tsx       # Modal de cursos optativos
│   ├── PensumShell.tsx               # Shell común para vistas de pensum (tema, reset, navegación)
│   └── ReverseHomologationModal.tsx  # Modal de homologación inversa
├── data/
│   └── faculties/
│       └── ingenieria/
│           └── isis/
│               ├── courses-isis-2025.json        # Plan de estudios 2025 (ISIS)
│               ├── courses-isis-old.json         # Plan de estudios anterior (ISIS)
│               └── homologations-isis.json       # Equivalencias entre planes (ISIS)
├── lib/
│   ├── curriculum.ts            # Gestión de versiones
│   ├── graph.ts                 # Lógica de grafos y requisitos
│   ├── homologations.ts         # Lógica de homologaciones
│   ├── storage.ts               # Persistencia en localStorage
│   ├── types.ts                 # Definiciones de tipos TypeScript
│   └── useCourseLayout.ts       # Hook para layout personalizado
├── package.json
├── tsconfig.json
├── tailwind.config.ts           # Configuración de Tailwind CSS
├── postcss.config.js            # Configuración de PostCSS
├── next.config.js               # Configuración de Next.js (legacy)
├── next.config.mjs              # Configuración de Next.js (ES modules)
└── README.md                    # Esta documentación
```

## Cómo Usar

### 1. Seleccionar Plan de Estudios
Al abrir la aplicación, elige entre:
- **Pensum Antiguo**: Plan previo a 2025
- **Pensum 2025**: Plan actualizado 2025-2

### 2. Marcar Cursos Completados
- Haz clic en un curso **azul** (disponible) para marcarlo completado
- El curso se pone **verde** y desbloquea dependientes
- El click desmarca si ya estaba completado

### 3. Reorganizar Cursos
- Busca el ícono **⋮** en cada tarjeta
- Presiona y arrastra a otro semestre
- El sistema valida automáticamente:
  - Cursos libres (CBU, CLE, ELEC, EP) → van a cualquier semestre
  - Cursos con requisitos → solo después de sus prerequisitos
  - Intento inválido → alerta amigable

### 4. Monitorear Progreso
- Panel en esquina inferior izquierda muestra:
  - Créditos completados vs totales
  - Barra de progreso animada
  - Estadísticas de cursos (completados, disponibles, bloqueados)
- Haz clic en el botón para expandir/colapsar

### 5. Gestionar Homologaciones
- Clic en botón **"Homologaciones"** en barra superior
- **Cursos Adicionales**: Marca cursos completados fuera del plan
- **Materias Homologables**: Equivalencias entre planes
- Los créditos se suman automáticamente

### 6. Obtener Ayuda
- Botón **"?"** en esquina inferior derecha
- Información sobre CLE y electivas profesionales
- Guía completa con ejemplos y tips

### 7. Marcar Semestres Completos
- Checkbox en encabezado de cada semestre
- Marca/desmarca todos los cursos del semestre
- Cambio se guarda automáticamente

## Significado de Colores

| Color | Significado | Acción |
|-------|-----------|--------|
| 🟢 **Verde** | Completado | Desmarcar si es necesario |
| 🔵 **Azul** | Disponible | Clic para marcar completado |
| ⚪ **Gris** | Bloqueado | Completar requisitos primero |
| 🏷️ **Badge**  | Homologado | Curso validado como equivalente |

## Tecnologías Utilizadas

- **Next.js 16** - Framework React con App Router
- **React 19** - Biblioteca de UI
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Estilos y responsividad
- **@dnd-kit** - Drag and drop profesional
- **@xyflow/react** - Visualización de grafos interactivos
- **PostCSS** - Procesamiento avanzado de CSS
- **Autoprefixer** - Prefijos CSS automáticos


## Almacenamiento Local

Los siguientes datos se guardan automáticamente:
- Cursos marcados como completados
- Posición personalizada de cursos en semestres
- Selecciones de cursos optativos
- Homologaciones y cursos adicionales
- Preferencia de tema (claro/oscuro)

Todos los datos se almacenan en localStorage del navegador. Cambiar de navegador o borrar cookies borrará los datos.

## Tipos de Cursos

| Tipo | Símbolo | Características |
|------|---------|-----------------|
| CBU | - | Curso Base Universitario, puede reordenarse libremente |
| CLE | CLE | Competencia en Lengua Extranjera |
| ELEC | ELEC | Electiva Profesional |
| EP | EP | Electiva Profesional especializada |
| Opcional | ? | Elige entre opciones disponibles |

## Estructura de Datos

Cada curso tiene este formato:

```json
{
  "code": "ISIS1105",
  "name": "Elementos de Programación",
  "credits": 4,
  "semester": 1,
  "prereq": [],
  "coreq": [],
  "tags": ["CBU"],
  "optional": false,
  "optionalGroup": null
}
```

## Modo Oscuro

La aplicación detecta automáticamente:
- Preferencias del sistema operativo
- Tema almacenado en localStorage
- Botón de toggle en barra superior

El tema se aplica a todos los componentes incluyendo:
- Panel de créditos completados
- Panel de ayuda
- Modales
- Tablas y estadísticas

## Despliegue

### GitHub Pages
```bash
npm run deploy
```

### Netlify / Vercel
```bash
npm run build
# Sube la carpeta 'out' o 'build' según el servicio
```

## Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## Licencia

Este proyecto está disponible bajo licencia de código abierto para fines educativos.

## Contacto

Para reportar bugs o solicitar features, abre un issue en GitHub o envía un correo a ma.velandia2@uniandes.edu.co.

---

**Última actualización**: Enero 2026  
**Versión**: 0.1.0  
**Creado por**: Miguel Angel Velandia
