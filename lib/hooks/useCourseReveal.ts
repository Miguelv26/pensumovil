import { useCallback, useEffect, useState, type RefObject } from 'react'

const FLASH_ATTRIBUTE = 'data-search-flash'
const FLASH_ANIMATION = 'course-search-flash' // keyframes en app/globals.css

/**
 * La columna de escritorio (SemesterColumnsGrid) y la lista de celular (MobileSemesterList)
 * renderizan el mismo curso en paralelo y una queda oculta por CSS: se toma la que se ve.
 */
function findVisibleCourseElement(container: HTMLElement | null, code: string) {
  if (!container) return null
  return Array.from(container.querySelectorAll<HTMLElement>('[data-course-code]'))
    .find(element => element.dataset.courseCode === code && element.getClientRects().length > 0) ?? null
}

function revealCourseElement(element: HTMLElement) {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const inDesktopColumns = Boolean(element.closest('[data-testid="semester-columns-desktop"]'))
  // En escritorio basta el scroll horizontal hasta la columna (y el vertical solo si hace falta);
  // en la lista de celular se centra la fila.
  element.scrollIntoView?.({
    behavior: reduceMotion ? 'auto' : 'smooth',
    block: inDesktopColumns ? 'nearest' : 'center',
    inline: 'center',
  })
  element.focus({ preventScroll: true })

  // Atributo fuera de React (no lo pisa un re-render de la tarjeta). Quitarlo y forzar un reflow
  // reinicia la animacion si se busca el mismo curso dos veces seguidas.
  element.removeAttribute(FLASH_ATTRIBUTE)
  void element.offsetWidth
  element.setAttribute(FLASH_ATTRIBUTE, '')
  const clearFlash = (event: AnimationEvent) => {
    if (event.animationName !== FLASH_ANIMATION) return
    element.removeAttribute(FLASH_ATTRIBUTE)
    element.removeEventListener('animationend', clearFlash)
  }
  element.addEventListener('animationend', clearFlash)
}

/**
 * Lleva a la vista la tarjeta de un curso del mapa, le pasa el foco y la resalta un momento
 * (lo usa el buscador de la barra). Espera al render siguiente a la seleccion, para que el curso
 * ya este en el DOM (p. ej. si hubo que volver a mostrar su area en el filtro) y el layout ya
 * refleje el panel de detalle abierto.
 */
export function useCourseReveal(containerRef: RefObject<HTMLElement | null>) {
  const [request, setRequest] = useState<{ code: string; id: number } | null>(null)

  useEffect(() => {
    if (!request) return
    const frame = requestAnimationFrame(() => {
      const element = findVisibleCourseElement(containerRef.current, request.code)
      if (element) revealCourseElement(element)
    })
    return () => cancelAnimationFrame(frame)
  }, [request, containerRef])

  return useCallback((code: string) => {
    setRequest(previous => ({ code, id: (previous?.id ?? 0) + 1 }))
  }, [])
}
