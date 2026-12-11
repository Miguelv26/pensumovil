import type { TourStep } from './types'

/**
 * Version movil de defaultTour.ts: se usa en vez del tour de escritorio cuando la pantalla es
 * angosta (ver MOBILE_BREAKPOINT_PX en useGuidedTour.ts). En el celular no se arrastra: una
 * materia se mueve desde su detalle ("Mover a otro semestre"), y las demas opciones viven en la
 * hoja que abre el ⋯ de la barra.
 *
 * Los selectores compartidos con defaultTour.ts apuntan a los MISMOS atributos que usan los
 * componentes moviles (MobileSemesterList.tsx, CourseListRow.tsx, la barra de celular de
 * CourseMapToolbar.tsx); useGuidedTour.ts resuelve la copia visible cuando el mismo atributo
 * existe tambien (oculto) en las columnas de escritorio.
 */
export const mobileTour: TourStep[] = [
  {
    popover: {
      title: 'Bienvenido a PensuMovil',
      description: 'En un minuto te muestro cómo marcar lo que ya viste y organizar lo que te falta. Puedes cerrarlo cuando quieras y verlo otra vez desde el menú ⋯.',
    },
  },
  {
    element: '[data-tour="tour-version"]',
    popover: {
      title: 'Tu versión del pensum',
      description: 'Toca aquí para cambiar de versión del pensum o escoger si empezaste con Cálculo Diferencial o con Precálculo.',
      side: 'bottom',
    },
  },
  {
    element: '[data-course-code] button.m-cinta',
    popover: {
      title: 'Marca lo que ya viste',
      description: 'Toca la cinta de color de una materia para marcarla como aprobada. Otro toque la desmarca.',
      side: 'bottom',
    },
  },
  {
    element: '[data-course-code] .m-cuerpo',
    popover: {
      title: 'Detalle y mover',
      description: 'Toca el nombre para ver qué pide, la regla oficial y sus equivalencias. Ahí está "Mover a otro semestre"; después de moverla aparece Deshacer abajo.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-semester-complete"]',
    popover: {
      title: 'Marca un semestre completo',
      description: 'Este cuadro marca o desmarca todas las materias del semestre de una sola vez.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-progress"]',
    popover: {
      title: 'Tu progreso',
      description: 'Toca tus créditos o tus requisitos para ver la transición, los requisitos de grado, el avance por área y el historial.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-mobile-menu"]',
    popover: {
      title: 'Todo lo demás',
      description: 'En el ⋯ están el filtro por áreas, editar tu pensum, descargar el PDF, ordenar automáticamente, cómo funcionan las electivas, el tema oscuro y este tutorial.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-add-semester"]',
    popover: {
      title: 'Agrega semestres',
      description: 'Al final de la lista, o con "Agregar semestre aquí", agregas uno donde lo necesites. El ⋮ de cada semestre lo vuelve intersemestral, lo mueve o lo elimina.',
      side: 'top',
    },
  },
  {
    popover: {
      title: 'Eso es todo',
      description: 'Puedes repetir este tutorial cuando quieras desde el menú ⋯.',
    },
  },
]
