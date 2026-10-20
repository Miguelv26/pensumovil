'use client'

import { useEffect } from 'react'
import { useAnimationControls, useReducedMotion } from 'framer-motion'

/**
 * Sacude horizontalmente un elemento cada vez que cambia `triggerKey` (> 0). Se usa para que
 * un semestre "rebote" cuando se intenta pasar su maximo de creditos. Respeta la preferencia
 * de movimiento reducido: en ese caso no anima (el resaltado y el mensaje siguen apareciendo).
 */
export function useRejectionShake(triggerKey: number | undefined) {
  const controls = useAnimationControls()
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    if (!triggerKey || prefersReducedMotion) return
    void controls.start({
      x: [0, -10, 10, -7, 7, -4, 4, 0],
      transition: { duration: 0.55, ease: 'easeInOut' },
    })
  }, [triggerKey, prefersReducedMotion, controls])

  return controls
}
