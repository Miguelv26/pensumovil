/**
 * Reglas oficiales de prerrequisitos (Registro, periodo 2026-20).
 *
 * Fuente: data/referencias/prerrequisitos-oficiales.json. Cada curso trae su regla
 * como texto, por ejemplo "(MATE 1203 O MATE 1204) Y FISI 1518 Y (LENG 1156 O ENGL7)":
 * - `Y` / `O` con parentesis; `Y` liga mas fuerte que `O`.
 * - `ABCD 1234*`: el curso se puede ver al mismo tiempo (correquisito permitido).
 * - Tokens que no son cursos (ENGL7, RLEC1, RDOM1, MUS070.0...) son examenes o requisitos.
 *
 * La regla oficial NO reemplaza la lista `prereq` de cada pensum: muchas reglas piden codigos
 * viejos, cursos de otros programas o examenes que el estudiante no puede marcar en el mapa, y
 * aplicarlas de forma estricta bloquearia cursos que si puede inscribir. Se usa como una ruta
 * alternativa (ver lib/graph.ts): un curso se desbloquea si se cumple su lista del pensum O su
 * regla oficial.
 */

import officialData from '@/data/referencias/prerrequisitos-oficiales.json'
import { isCompletedByEquivalence } from '@/lib/courseEquivalences'
import type { Course } from '@/lib/types'

export type OfficialRequirementKind = 'idioma-lectura-ingles' | 'idioma-dominio'

export type OfficialPrereqExpr =
  | { kind: 'course'; code: string; concurrent: boolean }
  | { kind: 'exam'; code: string; requirement: OfficialRequirementKind | null }
  | { kind: 'all'; items: OfficialPrereqExpr[] }
  | { kind: 'any'; items: OfficialPrereqExpr[] }

export type OfficialPrerequisite = {
  code: string
  text: string
  expr: OfficialPrereqExpr
  period: number
}

type RawOfficialCourse = {
  periodo_fuente: number
  prerrequisitos_texto: string | null
  correquisito_codigo: string | null
  creditos_oficiales: number | null
}

const rawCourses = (officialData as unknown as { cursos: Record<string, RawOfficialCourse> }).cursos

// Prefijos de examenes de ingles y de segunda lengua que aparecen en las reglas. Se cumplen con
// las casillas de requisito de idioma del pensum (generalEducationTag), no con un curso.
const ENGLISH_EXAM_PREFIXES = ['ENGL', 'RLEC', 'INLE', 'INGL', 'RLEN']
const SECOND_LANGUAGE_EXAM_PREFIXES = ['RDOM']

const COMPLEMENTARY_SECTION_PATTERN = /^[A-Z]{4}-\d{4}C$/

const TOKEN_PATTERN =/\(|\)|\bY\b|\bO\b|[A-Z]{4}\s?\d{4}[A-Z]?\*?|[A-Z]{2,6}\d+(?:\.\d+)?\*?/g

function examRequirement(code: string): OfficialRequirementKind | null {
  const prefix = code.match(/^[A-Z]+/)?.[0] ?? ''
  if (ENGLISH_EXAM_PREFIXES.includes(prefix)) return 'idioma-lectura-ingles'
  if (SECOND_LANGUAGE_EXAM_PREFIXES.includes(prefix)) return 'idioma-dominio'
  return null
}

function simplify(kind: 'all' | 'any', items: OfficialPrereqExpr[]): OfficialPrereqExpr {
  // Aplana grupos anidados del mismo tipo: (A Y (B Y C)) -> (A Y B Y C).
  const flat = items.flatMap(item => (item.kind === kind ? item.items : [item]))
  return flat.length === 1 ? flat[0] : { kind, items: flat }
}

/**
 * Convierte el texto de una regla oficial en un arbol. Devuelve null si el texto esta vacio.
 * Es tolerante: un parentesis sin cerrar se cierra al final y los tokens desconocidos se ignoran.
 */
export function parseOfficialPrerequisite(text: string | null | undefined): OfficialPrereqExpr | null {
  const tokens = (text ?? '').match(TOKEN_PATTERN) ?? []
  if (tokens.length === 0) return null
  let pos = 0
  const peek = () => tokens[pos]

  const parseAny = (): OfficialPrereqExpr | null => {
    const items: OfficialPrereqExpr[] = []
    const first = parseAll()
    if (first) items.push(first)
    while (peek() === 'O') {
      pos += 1
      const next = parseAll()
      if (next) items.push(next)
    }
    return items.length ? simplify('any', items) : null
  }

  const parseAll = (): OfficialPrereqExpr | null => {
    const items: OfficialPrereqExpr[] = []
    const first = parseAtom()
    if (first) items.push(first)
    while (peek() === 'Y') {
      pos += 1
      const next = parseAtom()
      if (next) items.push(next)
    }
    return items.length ? simplify('all', items) : null
  }

  const parseAtom = (): OfficialPrereqExpr | null => {
    const token = peek()
    if (token === undefined || token === ')' || token === 'Y' || token === 'O') return null
    pos += 1
    if (token === '(') {
      const inner = parseAny()
      if (peek() === ')') pos += 1
      return inner
    }
    const concurrent = token.endsWith('*')
    const bare = token.replace(/\*$/, '')
    const courseMatch = bare.match(/^([A-Z]{4})\s?(\d{4}[A-Z]?)$/)
    if (courseMatch) return { kind: 'course', code: `${courseMatch[1]}-${courseMatch[2]}`, concurrent }
    return { kind: 'exam', code: bare, requirement: examRequirement(bare) }
  }

  return parseAny()
}

const cache = new Map<string, OfficialPrerequisite | null>()

export function getOfficialPrerequisite(code: string): OfficialPrerequisite | null {
  if (cache.has(code)) return cache.get(code) ?? null
  const raw = rawCourses[code]
  const text = raw?.prerrequisitos_texto?.trim() ?? ''
  const expr = text ? parseOfficialPrerequisite(text) : null
  const result = raw && expr ? { code, text, expr, period: raw.periodo_fuente } : null
  cache.set(code, result)
  return result
}

export function getOfficialPrerequisiteExpr(code: string): OfficialPrereqExpr | null {
  return getOfficialPrerequisite(code)?.expr ?? null
}

export type OfficialPrereqContext = {
  isCompleted: (code: string) => boolean
  // Un curso marcado con * se puede ver al mismo tiempo: cuenta si ya esta aprobado o si se puede
  // inscribir ahora (esta en el pensum y su propia lista de prerrequisitos se cumple).
  canTakeConcurrently: (code: string) => boolean
  isRequirementMet: (requirement: OfficialRequirementKind) => boolean
}

export function evaluateOfficialPrerequisite(expr: OfficialPrereqExpr, context: OfficialPrereqContext): boolean {
  switch (expr.kind) {
    case 'course':
      return context.isCompleted(expr.code) || (expr.concurrent && context.canTakeConcurrently(expr.code))
    case 'exam':
      return expr.requirement !== null && context.isRequirementMet(expr.requirement)
    case 'all':
      return expr.items.every(item => evaluateOfficialPrerequisite(item, context))
    case 'any':
      return expr.items.some(item => evaluateOfficialPrerequisite(item, context))
  }
}

/** Contexto estandar a partir del pensum cargado y los cursos aprobados. */
export function createOfficialPrereqContext(courseMap: Map<string, Course>, completedCourses: Set<string>): OfficialPrereqContext {
  const metRequirements = new Set<OfficialRequirementKind>()
  for (const code of completedCourses) {
    const tag = courseMap.get(code)?.generalEducationTag
    if (tag === 'idioma-lectura-ingles' || tag === 'idioma-dominio') metRequirements.add(tag)
  }
  // Un codigo de la regla cuenta como aprobado si se aprobo el mismo curso o su equivalente
  // confirmado de la reforma (por ejemplo CCDE-1101 por DERE-1300): ver lib/courseEquivalences.ts.
  const isDone = (code: string) => completedCourses.has(code)
  const isCompleted = (code: string) => isDone(code) || isCompletedByEquivalence(code, isDone)
  return {
    isCompleted,
    canTakeConcurrently: code => {
      if (isCompleted(code)) return true
      // Seccion complementaria (MATE-1207C): se inscribe junto con su curso y nunca esta en el pensum.
      if (COMPLEMENTARY_SECTION_PATTERN.test(code)) return true
      const course = courseMap.get(code)
      return Boolean(course && course.prereq.every(prereq => completedCourses.has(prereq)))
    },
    isRequirementMet: requirement => metRequirements.has(requirement),
  }
}

/** Nombre legible de un examen o requisito que aparece en una regla oficial. */
export function describeOfficialExam(code: string, requirement: OfficialRequirementKind | null): string {
  if (requirement === 'idioma-lectura-ingles') return `Requisito de inglés (${code})`
  if (requirement === 'idioma-dominio') return `Dominio de segunda lengua (${code})`
  return `Examen o requisito ${code}`
}
