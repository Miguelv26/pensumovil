/**
 * Avance por area del pensum: creditos aprobados frente a creditos del plan, agrupados por la
 * categoria de cada curso (Course.category).
 *
 * Usa los mismos cursos contados que el progreso general (resolveCountedCompletedCourses), asi que
 * respeta homologaciones y cursos optativos que reemplazan una casilla.
 */

import { resolveAreaAccentKey } from '@/lib/courseAccents'
import type { Course } from '@/lib/types'

export const UNCATEGORIZED_AREA_LABEL = 'Sin área'

export type AreaProgress = {
  key: string // clave normalizada (resolveAreaAccentKey), para buscar el color del area
  label: string // nombre tal como aparece en el pensum
  completedCredits: number
  totalCredits: number
}

/** Area principal de un curso: su primera categoria. */
export function getPrimaryArea(course: Course): string {
  const categories = Array.isArray(course.category) ? course.category : course.category ? [course.category] : []
  const first = categories.find(category => category.trim().length > 0)
  return first?.trim() ?? UNCATEGORIZED_AREA_LABEL
}

/**
 * @param courses cursos del pensum que se muestran en el mapa
 * @param countedCompleted cursos aprobados que cuentan, con sus creditos ya resueltos
 * @param resolveCountedCode casilla del pensum que llena un curso contado (un optativo que
 *   reemplaza una casilla suma en el area de esa casilla). Por defecto, el mismo codigo.
 */
export function computeAreaProgress(
  courses: Course[],
  countedCompleted: Course[],
  resolveCountedCode: (code: string) => string = code => code
): AreaProgress[] {
  const areas = new Map<string, AreaProgress>()
  const areaKeyByCode = new Map<string, string>()

  for (const course of courses) {
    // Los cursos adicionales no son parte del plan: solo suman si reemplazan una casilla.
    if (course.optionalGroup === 'additional-courses') continue
    const label = getPrimaryArea(course)
    const key = resolveAreaAccentKey(label)
    areaKeyByCode.set(course.code, key)
    const area = areas.get(key) ?? { key, label, completedCredits: 0, totalCredits: 0 }
    area.totalCredits += course.credits || 0
    areas.set(key, area)
  }

  for (const counted of countedCompleted) {
    const key = areaKeyByCode.get(resolveCountedCode(counted.code)) ?? areaKeyByCode.get(counted.code)
    const area = key ? areas.get(key) : undefined
    if (area) area.completedCredits += counted.credits || 0
  }

  return Array.from(areas.values())
    // Areas sin creditos en el plan (solo requisitos de 0 creditos) no aportan a la lectura.
    .filter(area => area.totalCredits > 0)
    .map(area => ({ ...area, completedCredits: Math.min(area.completedCredits, area.totalCredits) }))
}
