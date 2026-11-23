/**
 * Que cursos caben en cada casilla de electiva de un pensum (data/referencias/reglas-electivas.json),
 * por carrera ("{facultad}/{carrera}"). Cada regla agrupa las casillas de una misma bolsa de creditos
 * y dice que acepta: una lista de cursos, prefijos de codigo y/o un nivel minimo (ISIS-2XXX o mas).
 *
 * porConfirmar: la regla se dedujo de la descripcion del plan; hay que confirmarla con el
 * departamento. Es informativa: no cambia como se cuentan los creditos.
 */

import rulesData from '@/data/referencias/reglas-electivas.json'
import type { Course } from '@/lib/types'

export type ElectiveSlotRule = {
  casillas: string[]
  creditos: number
  acepta: {
    lista?: string[]
    prefijos?: string[]
    nivelMinimo?: number
  }
  porConfirmar?: boolean
  nota?: string
}

const rulesByCareer = (rulesData as { carreras: Record<string, ElectiveSlotRule[]> }).carreras

// Toda casilla de libre eleccion acepta cualquier curso con creditos (regla de la universidad).
const GENERIC_CLE_RULE: ElectiveSlotRule = {
  casillas: [],
  creditos: 0,
  acepta: { prefijos: ['*'] },
  nota: 'Cualquier curso con créditos que no haya llenado otra casilla.',
}

export function getElectiveSlotRule(faculty: string | undefined, career: string | undefined, course: Course): ElectiveSlotRule | null {
  const specific = faculty && career
    ? rulesByCareer[`${faculty}/${career}`]?.find(rule => rule.casillas.includes(course.code))
    : undefined
  if (specific) return specific
  if (course.generalEducationTag === 'cle' && /^CLE(-|$)/.test(course.code)) return GENERIC_CLE_RULE
  return null
}

/** Frase con lo que acepta la regla, por ejemplo "Cursos ISIS o MISW de nivel 2000 o superior". */
export function describeAcceptedCourses(rule: ElectiveSlotRule): string {
  const { lista, prefijos, nivelMinimo } = rule.acepta
  if (prefijos?.includes('*')) return 'Cualquier curso con créditos.'
  const parts: string[] = []
  if (prefijos?.length) {
    const list = prefijos.length > 1 ? `${prefijos.slice(0, -1).join(', ')} o ${prefijos[prefijos.length - 1]}` : prefijos[0]
    parts.push(`Cursos ${list}${nivelMinimo ? ` de nivel ${nivelMinimo} o superior` : ''}.`)
  }
  if (lista?.length) parts.push(`${prefijos?.length ? 'También: ' : 'Uno de: '}${lista.join(', ')}.`)
  return parts.join(' ')
}
