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
      description: 'Este tutorial rápido te muestra cómo planear tu carrera en unos pocos pasos. Puedes cerrarlo cuando quieras y volver a verlo con el botón "Tutorial".',
    },
  },
  {
    element: '[data-tour="tour-change-plan"]',
    popover: {
      title: 'Cambia de pensum',
      description: 'Desde aquí vuelves a elegir otra versión del pensum si necesitas comparar tu plan.',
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
      description: 'Aquí ves el porcentaje y los créditos completados sobre el total de la carrera.',
      side: 'left',
    },
  },
  {
    element: '[data-tour="tour-course-detail"]',
    popover: {
      title: 'Ve el detalle de una materia',
      description: 'Abre información completa del curso: descripción, prerrequisitos, correquisitos y, si aplica, opciones de homologación.',
      side: 'top',
    },
  },
  {
    element: '[data-tour="tour-credit-cap"]',
    popover: {
      title: 'Ajusta el tope de créditos',
      description: 'Este botón cambia el máximo de créditos permitidos por semestre según si tienes aprobada la condición correspondiente.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-add-semester"]',
    popover: {
      title: 'Agrega semestres si los necesitas',
      description: 'Pasa el mouse al final de la fila de semestres (o entre dos semestres) para revelar un botón "+" y agregar uno donde lo necesites.',
      side: 'left',
    },
  },
  {
    element: '[data-tour="tour-electivas-info"]',
    popover: {
      title: 'Dudas sobre electivas y CLE',
      description: 'Aquí encuentras las reglas de electivas, CLE y extracreditación de este pensum.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-trigger"]',
    popover: {
      title: '¡Listo!',
      description: 'Puedes repetir este tutorial cuando quieras desde este mismo botón.',
      side: 'bottom',
    },
  },
]
