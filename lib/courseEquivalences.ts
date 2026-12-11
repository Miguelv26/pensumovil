/**
 * Equivalencias de codigos de la reforma 2026-20: cursos aprobados con un codigo anterior que
 * cuentan como un curso del pensum nuevo (data/referencias/equivalencias.json).
 *
 * - modo "cualquiera": cualquiera de los codigos viejos cuenta como el nuevo (y al reves).
 * - modo "todos": hacen falta todos los viejos juntos (Escritura 1 + 2 -> Pensar, Comunicar y
 *   Colaborar); el nuevo si cuenta por cualquiera de los viejos.
 * - porConfirmar: equivalencia por nombre y tema, sin confirmar con la coordinacion. Se muestra,
 *   pero no se usa para desbloquear cursos.
 */

import equivalencesData from '@/data/referencias/equivalencias.json'

export type CourseEquivalence = {
  nuevo: string
  viejos: string[]
  modo: 'todos' | 'cualquiera'
  porConfirmar?: boolean
  nota?: string
}

const rules = (equivalencesData as { reglas: CourseEquivalence[] }).reglas

export function getAllCourseEquivalences(): readonly CourseEquivalence[] {
  return rules
}

/** Equivalencias donde el curso es el codigo nuevo (sus codigos anteriores). */
export function getPreviousCodes(code: string): CourseEquivalence[] {
  return rules.filter(rule => rule.nuevo === code)
}

/** Equivalencias donde el curso es un codigo anterior (su codigo nuevo). */
export function getNewerCodes(code: string): CourseEquivalence[] {
  return rules.filter(rule => rule.viejos.includes(code))
}

/** Todos los codigos equivalentes a uno (en ambos sentidos), para la busqueda. */
export function getEquivalentCodes(code: string): string[] {
  const codes = new Set<string>()
  for (const rule of getPreviousCodes(code)) rule.viejos.forEach(old => codes.add(old))
  for (const rule of getNewerCodes(code)) codes.add(rule.nuevo)
  codes.delete(code)
  return [...codes]
}

/**
 * ¿Cuenta `code` como aprobado por una equivalencia confirmada?
 * - Un codigo viejo cuenta si se aprobo su codigo nuevo.
 * - Un codigo nuevo cuenta si se aprobo un viejo (modo "cualquiera") o todos los viejos ("todos").
 */
export function isCompletedByEquivalence(code: string, isCompleted: (code: string) => boolean): boolean {
  for (const rule of rules) {
    if (rule.porConfirmar) continue
    if (rule.viejos.includes(code) && isCompleted(rule.nuevo)) return true
    if (rule.nuevo === code) {
      const met = rule.modo === 'todos' ? rule.viejos.every(isCompleted) : rule.viejos.some(isCompleted)
      if (met) return true
    }
  }
  return false
}
