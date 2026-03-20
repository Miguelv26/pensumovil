import type { Course, CBUValidationRule, CBUValidationResult } from '@/lib/types'

/**
 * Checks if a course is a CBU course.
 * Uses both code prefix detection and explicit cbuArea metadata.
 */
export function isCBUCourse(course: Course): boolean {
  // Check explicit metadata first
  if (course.cbuArea) return true
  // Fallback: check code prefix
  if (course.code.startsWith('CBU')) return true
  return false
}

/**
 * Filters only CBU courses from a list.
 */
export function filterCBUCourses(courses: Course[]): Course[] {
  return courses.filter(isCBUCourse)
}

/**
 * Groups CBU courses by area, resolving equivalences.
 * If equivalentAreas is provided, groups multiple areas as one.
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

  // If there are equivalent areas, merge them
  if (equivalentAreas && equivalentAreas.length > 0) {
    const merged: Record<string, string[]> = {}
    const processed = new Set<string>()

    equivalentAreas.forEach(equivalentGroup => {
      const existingAreas = equivalentGroup.filter(area => area in grouped)
      if (existingAreas.length > 0) {
        const mergedKey = existingAreas[0] // Use first area as key
        if (!processed.has(mergedKey)) {
          const allCodes = existingAreas.flatMap(area => grouped[area] ?? [])
          merged[mergedKey] = allCodes
          existingAreas.forEach(area => processed.add(area))
        }
      }
    })

    // Add non-equivalent areas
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
 * Validates CBU requirements for a set of completed courses.
 * Returns detailed breakdown of compliance and violations.
 */
export function validateCBU(
  completedCourses: Set<string>,
  allCourses: Map<string, Course>,
  rule: CBUValidationRule
): CBUValidationResult {
  const completedCBUCourses = Array.from(completedCourses)
    .map(code => allCourses.get(code))
    .filter((c): c is Course => c !== undefined && isCBUCourse(c))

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
