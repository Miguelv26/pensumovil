import type { Course } from '@/lib/types'
import type { OptionalCourseChoice } from '@/lib/storage'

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
 * Codigos que no suman en los totales de creditos porque otra materia de su grupo ya ocupa la
 * casilla. Una sola materia del grupo ocupa la casilla: la primera aprobada; si no hay aprobadas,
 * la de mas creditos (la primera, si empatan). Si la otra tambien esta aprobada:
 *   - con una eleccion que reemplaza otra casilla (cuenta como CLE o electiva), cuenta en esa
 *     casilla y no se cuenta aqui como sobrante;
 *   - sin eleccion, no ocupa ninguna casilla: no suma.
 * Sin `completedCodes` no depende de lo aprobado (asi lo usa el reacomodo automatico, para que
 * marcar una materia no mueva otras).
 */
export function findUncountedAlternatives(
  courses: Course[],
  completedCodes?: Set<string>,
  optionalChoices?: Map<string, OptionalCourseChoice>,
): Set<string> {
  const groups = new Map<string, Course[]>()
  for (const course of courses) {
    const group = alternativeGroupOf(course)
    if (!group) continue
    groups.set(group, [...(groups.get(group) ?? []), course])
  }

  const fillsAnotherSlot = (course: Course) =>
    Boolean(completedCodes?.has(course.code) && optionalChoices?.get(course.code)?.replacesCourse)

  const uncounted = new Set<string>()
  for (const members of groups.values()) {
    if (members.length < 2) continue
    const candidates = members.filter(course => !fillsAnotherSlot(course))
    if (candidates.length === 0) continue
    const holder = candidates.find(course => completedCodes?.has(course.code))
      ?? candidates.reduce((best, course) => ((course.credits || 0) > (best.credits || 0) ? course : best))
    candidates.forEach(course => { if (course !== holder) uncounted.add(course.code) })
  }
  return uncounted
}
