import type { TourStep } from './types'

/**
 * Tour unico, generico para cualquier carrera/pensum. CourseMap.tsx es el mismo componente
 * para todas las vistas del catalogo (ver data/faculties/index.json), asi que un solo set de
 * pasos alcanza: todos los controles a los que apunta (data-tour, [data-course-code]) existen
 * sin importar la carrera. skipMissingElement (ver useGuidedTour.ts) tolera los pocos casos
 * condicionales (ej. "Volver" solo si hay onBack).
 */
export const defaultTour: TourStep[] = [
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
      description: 'Aquí cambias de versión del pensum y escoges si empezaste con Cálculo Diferencial o con Precálculo.',
      side: 'bottom',
    },
  },
  {
    element: '[data-course-code] button.m-cinta',
    popover: {
      title: 'Marca lo que ya viste',
      description: 'Toca la cinta de color de una materia para marcarla como aprobada. Queda con ✓ y se abren las materias que dependían de ella. Otro toque la desmarca.',
      side: 'right',
    },
  },
  {
    element: '[data-course-code] .m-cuerpo',
    popover: {
      title: 'Mira qué pide y qué abre',
      description: 'Haz clic en el nombre para ver el detalle: unas líneas te muestran lo que pide (continua) y lo que abre (punteada), y a la derecha están la regla oficial y las equivalencias.',
      side: 'right',
    },
  },
  {
    element: '[data-course-code]',
    popover: {
      title: 'Arrastra para reorganizar',
      description: 'Arrastra una materia a otro semestre. Si te equivocas, abajo aparece Deshacer, y también sirven Ctrl+Z y Ctrl+Y. Si el movimiento rompe un prerrequisito o se pasa de créditos, te avisa.',
      side: 'right',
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
    element: '[data-tour="tour-add-semester"]',
    popover: {
      title: 'Agrega semestres',
      description: 'Con el + al final, o el que aparece entre dos semestres, agregas uno donde lo necesites. El ⋮ de cada semestre lo vuelve intersemestral, lo mueve o lo elimina.',
      side: 'left',
    },
  },
  {
    element: '[data-tour="tour-progress"]',
    popover: {
      title: 'Tu progreso',
      description: 'Toca tus créditos para abrir el progreso: la transición, los requisitos de grado, el avance por área y el historial de cambios.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-share"]',
    popover: {
      title: 'Guarda o comparte tu plan',
      description: 'Compartir crea un enlace con todo tu avance. Guárdalo para no perderlo si cambias de navegador.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-more-menu"]',
    popover: {
      title: 'Todo lo demás',
      description: 'En el menú ⋯ están el filtro por áreas, editar tu pensum, descargar el PDF, ordenar automáticamente, cómo funcionan las electivas, el tema oscuro y este tutorial.',
      side: 'bottom',
    },
  },
  {
    popover: {
      title: 'Eso es todo',
      description: 'Puedes repetir este tutorial cuando quieras desde el menú ⋯.',
    },
  },
]
