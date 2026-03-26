import type { Course, CBUValidationRule, CBUValidationResult } from '@/lib/types'
import { tryGetCareerRulesetConfig } from '@/lib/careerRulesetConfigRegistry'

type CBUDetectionContext = {
  ruleset?: string
  cbuCodePrefixes?: string[]
  allowLegacyCBUPrefixFallback?: boolean
}

type ResolvedCBUDetectionConfig = {
  codePrefixes: string[]
  allowLegacyCBUPrefixFallback: boolean
}

const LEGACY_CBU_PREFIX = 'CBU'

function resolveCBUDetectionConfig(context?: CBUDetectionContext): ResolvedCBUDetectionConfig {
  const rulesetConfig = tryGetCareerRulesetConfig(context?.ruleset)
  const configuredPrefixes = context?.cbuCodePrefixes ?? rulesetConfig?.cbuIdentification?.codePrefixes ?? []

  const allowLegacyFallbackFromConfig = rulesetConfig?.cbuIdentification?.allowLegacyCBUPrefixFallback
  const allowLegacyCBUPrefixFallback =
    context?.allowLegacyCBUPrefixFallback ??
    allowLegacyFallbackFromConfig ??
    (context?.ruleset === 'isis-old' || context?.ruleset === undefined)

  return {
    codePrefixes: configuredPrefixes,
    allowLegacyCBUPrefixFallback,
  }
}

function hasCBUMetadata(course: Course): boolean {
  return typeof course.cbuArea === 'string' && course.cbuArea.trim().length > 0
}

/**
 * Verifica si un curso es CBU.
 * Jerarquia de resolucion:
 * 1) metadata explicita (cbuArea)
 * 2) prefijos CBU definidos por ruleset/configuracion
 * 3) fallback legacy de prefijo CBU (solo si esta habilitado)
 */
export function isCBUCourse(course: Course, context?: CBUDetectionContext): boolean {
  if (hasCBUMetadata(course)) return true

  const detection = resolveCBUDetectionConfig(context)

  if (detection.codePrefixes.some(prefix => course.code.startsWith(prefix))) {
    return true
  }

  if (detection.allowLegacyCBUPrefixFallback && course.code.startsWith(LEGACY_CBU_PREFIX)) {
    return true
  }

  return false
}

/**
 * Filtra solo cursos CBU de una lista.
 */
export function filterCBUCourses(courses: Course[], context?: CBUDetectionContext): Course[] {
  return courses.filter(course => isCBUCourse(course, context))
}

/**
 * Agrupa cursos CBU por area, resolviendo equivalencias.
 * Si equivalentAreas existe, agrupa varias areas como una sola.
 */
export function groupCBUByArea(
  cbuCourses: Course[],
  equivalentAreas?: string[][]
): Record<string, string[]> {
  const grouped: Record<string, string[]> = {}

  cbuCourses.forEach(course => {
    const area = course.cbuArea || 'Sin clasificar'
    if (!grouped[area]) {
      grouped[area] = []
    }
    grouped[area].push(course.code)
  })

  // Si existen areas equivalentes, fusionarlas
  if (equivalentAreas && equivalentAreas.length > 0) {
    const merged: Record<string, string[]> = {}
    const processed = new Set<string>()

    equivalentAreas.forEach(equivalentGroup => {
      const existingAreas = equivalentGroup.filter(area => area in grouped)
      if (existingAreas.length > 0) {
        const mergedKey = existingAreas[0] // Usar la primera area como clave
        if (!processed.has(mergedKey)) {
          const allCodes = existingAreas.flatMap(area => grouped[area] ?? [])
          merged[mergedKey] = allCodes
          existingAreas.forEach(area => processed.add(area))
        }
      }
    })

    // Agregar areas no equivalentes
    Object.keys(grouped).forEach(area => {
      if (!processed.has(area)) {
        merged[area] = grouped[area]
      }
    })

    return merged
  }

  return grouped
}

/**
 * Valida requisitos CBU para un conjunto de cursos completados.
 * Devuelve desglose detallado de cumplimiento y violaciones.
 */
export function validateCBU(
  completedCourses: Set<string>,
  allCourses: Map<string, Course>,
  rule: CBUValidationRule,
  context?: CBUDetectionContext
): CBUValidationResult {
  const completedCBUCourses = Array.from(completedCourses)
    .map(code => allCourses.get(code))
    .filter((c): c is Course => c !== undefined && isCBUCourse(c, context))

  const coursesCount = completedCBUCourses.length
  const creditsCount = completedCBUCourses.reduce((sum, c) => sum + (c.credits || 0), 0)
  const coursesByArea = groupCBUByArea(completedCBUCourses, rule.equivalentAreas)
  const areasCount = Object.keys(coursesByArea).length

  const violations: CBUValidationResult['violations'] = {}

  if (coursesCount < rule.minCourses) {
    violations.courses = `Se requieren mínimo ${rule.minCourses} cursos CBU (tienes ${coursesCount})`
  }
  if (creditsCount < rule.minCredits) {
    violations.credits = `Se requieren mínimo ${rule.minCredits} créditos CBU (tienes ${creditsCount})`
  }
  if (areasCount < rule.minAreas) {
    violations.areas = `Se requieren mínimo ${rule.minAreas} áreas CBU distintas (tienes ${areasCount})`
  }

  return {
    isValid: Object.keys(violations).length === 0,
    coursesCount,
    creditsCount,
    areasCount,
    coursesByArea,
    violations,
  }
}
