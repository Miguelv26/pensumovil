import type { TourStep } from './types'

/**
 * Tour unico, generico para cualquier carrera/pensum. CourseMap.tsx es el mismo componente
 * para todas las vistas del catalogo (ver data/faculties/index.json), asi que un solo set de
 * pasos alcanza: todos los controles a los que apunta (data-tour, [data-course-code]) existen
 * sin importar la carrera. skipMissingElement (ver useGuidedTour.ts) tolera los pocos casos
 * condicionales (ej. "Volver" solo si hay onBack, el tope de creditos solo si aplica).
 */
export const defaultTour: TourStep[] = [
  {
    popover: {
      title: 'Bienvenido a PensuMovil',
      description: 'Este tutorial rápido te muestra cómo planear tu carrera en unos pocos pasos. Puedes cerrarlo cuando quieras y volver a verlo desde el menú "Más".',
    },
  },
  {
    element: '[data-tour="tour-change-plan"]',
    popover: {
      title: 'Cambia de pensum',
      description: 'Desde aquí vuelves a la lista de versiones del pensum. También puedes cambiar de versión con el menú bajo el nombre de la carrera.',
      side: 'bottom',
    },
  },
  {
    element: '[data-course-code]',
    popover: {
      title: 'Marca cursos completados',
      description: 'Haz clic en un curso disponible (azul) para marcarlo como completado. Se pondrá verde y desbloqueará los cursos que dependían de él.',
      side: 'right',
    },
  },
  {
    element: '[data-tour="tour-semester-complete"]',
    popover: {
      title: 'Marca un semestre completo',
      description: 'Este checkbox marca o desmarca todos los cursos del semestre de una sola vez.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-drag-toggle"]',
    popover: {
      title: 'Activa el modo de arrastre',
      description: 'Antes de mover un curso a otro semestre, actívalo aquí para evitar arrastres accidentales.',
      side: 'bottom',
    },
  },
  {
    element: '[data-course-code]',
    popover: {
      title: 'Arrastra para reorganizar',
      description: 'Con el modo activo, arrastra cualquier curso a otro semestre. Si el movimiento rompe un prerrequisito o correquisito, verás una alerta señalando el curso que lo bloquea.',
      side: 'top',
    },
  },
  {
    element: '[data-tour="tour-progress"]',
    popover: {
      title: 'Sigue tu progreso',
      description: 'Aquí ves el porcentaje y los créditos completados. Haz clic para abrir el panel de Progreso: requisitos de grado (CBU, CLE, idiomas…) y avance por área.',
      side: 'left',
    },
  },
  {
    element: '[data-tour="tour-course-detail"]',
    popover: {
      title: 'Ve el detalle de una materia',
      description: 'El botón (i) de cada curso abre su detalle en el panel lateral: prerrequisitos, regla oficial, equivalencias y, si aplica, homologación o electivas.',
      side: 'top',
    },
  },
  {
    element: '[data-tour="tour-add-semester"]',
    popover: {
      title: 'Agrega semestres si los necesitas',
      description: 'Usa el "+" entre dos semestres o al final de la fila para agregar uno donde lo necesites. El menú ⋮ de cada semestre lo marca como intersemestral, lo mueve o lo elimina.',
      side: 'left',
    },
  },
  {
    element: '[data-tour="tour-more-menu"]',
    popover: {
      title: 'Más opciones',
      description: 'En este menú están la información del pensum (reglas de electivas, CLE y extracreditación), el historial de cambios, formatear o restablecer el orden, el tema claro u oscuro, limpiar todo y este mismo tutorial.',
      side: 'bottom',
    },
  },
  {
    popover: {
      title: '¡Listo!',
      description: 'Puedes repetir este tutorial cuando quieras desde el menú "Más" → Tutorial.',
    },
  },
]
