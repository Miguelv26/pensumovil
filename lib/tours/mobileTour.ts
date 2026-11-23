import type { TourStep } from './types'

/**
 * Version movil de defaultTour.ts: se usa en vez del tour de escritorio cuando la pantalla es
 * angosta (ver MOBILE_BREAKPOINT_PX en useGuidedTour.ts). No es un mapeo 1:1 — en movil no hay
 * arrastre de cursos (se reemplazo por el selector "Mover a otro semestre" dentro de la hoja de
 * detalle) y varios botones de la barra de escritorio (historial, areas, tope de creditos,
 * tutorial, info del pensum, exportar/compartir) viven detras del menu "⋮", asi que se resumen en
 * un solo paso en vez de resaltarlos uno por uno dentro de una hoja cerrada.
 *
 * Los selectores compartidos con defaultTour.ts (`[data-course-code]`, `tour-semester-complete`,
 * `tour-course-detail`, `tour-add-semester`, `tour-change-plan`, `tour-progress`) apuntan a los
 * MISMOS atributos que ya usan los componentes moviles (MobileSemesterList.tsx, CourseListRow.tsx,
 * el header compacto de CourseMapToolbar.tsx) — useGuidedTour.ts se encarga de resolver la copia
 * visible cuando el mismo atributo existe tambien (oculto) en el carrusel de escritorio.
 */
export const mobileTour: TourStep[] = [
  {
    popover: {
      title: 'Bienvenido a PensuMovil',
      description: 'Este tutorial rápido te muestra cómo planear tu carrera en unos pocos pasos. Puedes cerrarlo cuando quieras y volver a verlo desde el menú "⋮".',
    },
  },
  {
    element: '[data-tour="tour-change-plan"]',
    popover: {
      title: 'Cambia de pensum',
      description: 'Desde aquí vuelves a la lista de versiones del pensum. También puedes cambiar de versión tocando el nombre de la versión, bajo la carrera.',
      side: 'bottom',
    },
  },
  {
    element: '[data-course-code]',
    popover: {
      title: 'Marca cursos completados',
      description: 'Toca un curso disponible (azul) para marcarlo como completado. Se pondrá verde y desbloqueará los cursos que dependían de él.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-semester-complete"]',
    popover: {
      title: 'Marca un semestre completo',
      description: 'Este botón marca o desmarca todos los cursos del semestre de una sola vez.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-course-detail"]',
    popover: {
      title: 'Ve el detalle y mueve una materia',
      description: 'Toca el botón (i) para ver prerrequisitos, correquisitos y, si aplica, homologación o electivas. Ahí también encuentras "Mover a otro semestre" para reubicar el curso — si el movimiento rompe un prerrequisito o el tope de créditos, verás una alerta explicando por qué.',
      side: 'top',
    },
  },
  {
    element: '[data-tour="tour-progress"]',
    popover: {
      title: 'Sigue tu progreso',
      description: 'Aquí ves el porcentaje y los créditos completados. Tócalo para ver los requisitos de grado que ya cumples (CBU, CLE, idiomas…) y tu avance por área.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-mobile-menu"]',
    popover: {
      title: 'Más opciones',
      description: 'Aquí encuentras deshacer/rehacer, historial de cambios, filtro por áreas, tope de créditos, exportar a PDF, compartir tu plan, este mismo tutorial, y las reglas de electivas/CLE de este pensum.',
      side: 'bottom',
    },
  },
  {
    element: '[data-tour="tour-add-semester"]',
    popover: {
      title: 'Agrega semestres si los necesitas',
      description: 'Al final de la lista, o con "Agregar semestre aquí" entre dos semestres, agregas uno donde lo necesites. El menú ⋮ de cada semestre lo marca como intersemestral, lo mueve o lo elimina.',
      side: 'top',
    },
  },
  {
    popover: {
      title: '¡Listo!',
      description: 'Puedes repetir este tutorial cuando quieras desde el menú "⋮" → Tutorial.',
    },
  },
]
