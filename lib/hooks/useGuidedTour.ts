'use client'

import { useCallback, useEffect, useRef } from 'react'
import { driver, type Driver, type DriveStep } from 'driver.js'
import type { TourStep } from '@/lib/tours/types'

const TOUR_SEEN_KEY = 'prereq-radar-tour-seen'
const FORCE_VISIBLE_CLASS = 'tour-force-visible'
// Corte movil/escritorio consistente con el resto de la app (ver CourseNode.tsx,
// SemesterColumnsGrid.tsx, y el breakpoint `sm` de Tailwind).
const MOBILE_BREAKPOINT_PX = 640

type UseGuidedTourReturn = {
  /** Inicia (o reinicia) el tour manualmente, sin tocar el flag de "ya visto". */
  startTour: () => void
  /** Si hay pasos para este pensum — controla si el boton de tutorial se muestra. */
  hasTour: boolean
  /** Inicia el tour una sola vez, la primera vez que alguien visita la app (localStorage). */
  startTourIfFirstVisit: () => void
}

// Varios `data-tour`/`[data-course-code]` existen dos veces en el DOM a la vez: una vez en el
// carrusel de escritorio (SemesterColumnsGrid, oculto con `hidden sm:block` en movil) y otra en
// la lista vertical movil (MobileSemesterList, oculta con `sm:hidden` en escritorio) — ambas
// comparten los mismos valores de atributo para que el mismo paso de tour funcione en las dos
// vistas sin duplicar markup. `document.querySelector` por si solo siempre devuelve el PRIMERO
// en el DOM (el de escritorio), que puede estar oculto; esto elige el que realmente este visible.
function resolveVisibleElement(selector: string): Element | undefined {
  const matches = Array.from(document.querySelectorAll(selector))
  return matches.find(el => (el as HTMLElement).offsetParent !== null) ?? matches[0]
}

function toDriveSteps(steps: TourStep[]): DriveStep[] {
  return steps.map(step => ({
    element: step.element ? (() => resolveVisibleElement(step.element!) as Element) : undefined,
    popover: step.popover,
  }))
}

/**
 * Envuelve driver.js: arma un Driver a partir de los pasos del pensum activo y lo destruye al
 * desmontar. `skipMissingElement` deja que un mismo set de pasos sirva aunque algunos botones
 * sean condicionales (ej. el toggle de creditos o "Volver" solo existen en ciertas vistas) sin
 * tener que filtrar el arreglo de pasos a mano por cada condicion de render.
 *
 * `mobileSteps` (opcional) reemplaza el tour completo cuando el ancho de pantalla es movil al
 * momento de iniciarlo — el arrastre de cursos y varios botones de la barra de escritorio no
 * tienen equivalente 1:1 en movil (ver lib/tours/mobileTour.ts), asi que ese caso usa un guion
 * separado en vez de intentar adaptar los mismos pasos sobre la marcha.
 */
export function useGuidedTour(steps: TourStep[] | null, mobileSteps?: TourStep[] | null): UseGuidedTourReturn {
  const driverRef = useRef<Driver | null>(null)

  const startTour = useCallback(() => {
    if (!steps || steps.length === 0) return
    const isMobile = typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX
    const activeSteps = isMobile && mobileSteps && mobileSteps.length > 0 ? mobileSteps : steps

    driverRef.current?.destroy()
    driverRef.current = driver({
      showProgress: true,
      smoothScroll: true,
      allowClose: true,
      skipMissingElement: true,
      steps: toDriveSteps(activeSteps),
      // Estilo: radio de resaltado mas redondeado (calza con las tarjetas rounded-lg/xl de la
      // app) y algo mas de aire entre la tarjeta resaltada y el popover. Textos en español —
      // driver.js trae "Next"/"Previous"/"{{current}} of {{total}}" por defecto.
      stageRadius: 10,
      popoverOffset: 14,
      progressText: 'Paso {{current}} de {{total}}',
      nextBtnText: 'Siguiente →',
      prevBtnText: '← Atrás',
      doneBtnText: '¡Listo! ✓',
      // Algunos pasos apuntan a controles que normalmente solo aparecen al pasar el mouse (ej.
      // el "+" de agregar semestre). Forzarlos visibles mientras el tour los resalta evita que
      // el spotlight quede sobre una caja vacia; se revierte al pasar al siguiente paso o cerrar.
      onHighlightStarted: element => element?.classList.add(FORCE_VISIBLE_CLASS),
      onDeselected: element => element?.classList.remove(FORCE_VISIBLE_CLASS),
      onDestroyed: () => {
        document.querySelectorAll(`.${FORCE_VISIBLE_CLASS}`).forEach(el => el.classList.remove(FORCE_VISIBLE_CLASS))
      },
    })
    driverRef.current.drive()
  }, [steps, mobileSteps])

  const startTourIfFirstVisit = useCallback(() => {
    if (typeof window === 'undefined') return
    if (window.localStorage.getItem(TOUR_SEEN_KEY) === '1') return
    startTour()
    window.localStorage.setItem(TOUR_SEEN_KEY, '1')
  }, [startTour])

  useEffect(() => () => driverRef.current?.destroy(), [])

  return { startTour, hasTour: Boolean(steps?.length), startTourIfFirstVisit }
}
