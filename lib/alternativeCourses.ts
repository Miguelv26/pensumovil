import type { Course } from '@/lib/types'

/**
 * Materias alternativas: "una de las dos" (o de varias). Se ve solo una, asi que en los totales
 * de creditos por semestre cuenta solo una:
 *   - grupo `web-empresarial` del pensum antiguo de Sistemas (ISIS-3425 o ISIS-3710);
 *   - Escritura II o Pensar, Comunicar y Colaborar cuando solo hay Escritura I (lo marca la capa
 *     de la transicion 2026-20 con `alternativeGroup`).
 */
const ALTERNATIVE_OPTIONAL_GROUPS = new Set(['web-empresarial'])

export function alternativeGroupOf(course: Course): string | undefined {
  if (course.alternativeGroup) return course.alternativeGroup
  if (course.optionalGroup && ALTERNATIVE_OPTIONAL_GROUPS.has(course.optionalGroup)) return course.optionalGroup
  return undefined
}

/**
 * Codigos que no suman en los totales de creditos porque otra materia de su grupo ya cuenta.
 * Si alguna del grupo esta aprobada, cuentan las aprobadas; si no, cuenta la de mas creditos (la
 * primera, si empatan). Sin `completedCodes` no depende de lo aprobado (asi lo usa el reacomodo
 * automatico, para que marcar una materia no mueva otras).
 */
export function findUncountedAlternatives(courses: Course[], completedCodes?: Set<string>): Set<string> {
  const groups = new Map<string, Course[]>()
  for (const course of courses) {
    const group = alternativeGroupOf(course)
    if (!group) continue
    groups.set(group, [...(groups.get(group) ?? []), course])
  }

  const uncounted = new Set<string>()
  for (const members of groups.values()) {
    if (members.length < 2) continue
    const approved = completedCodes ? members.filter(course => completedCodes.has(course.code)) : []
    if (approved.length > 0) {
      members.forEach(course => { if (!completedCodes?.has(course.code)) uncounted.add(course.code) })
      continue
    }
    const counted = members.reduce((best, course) => ((course.credits || 0) > (best.credits || 0) ? course : best))
    members.forEach(course => { if (course !== counted) uncounted.add(course.code) })
  }
  return uncounted
}
