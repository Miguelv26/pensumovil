import { describe, expect, it } from 'vitest'

import { isCBUCourse, validateCBU } from '@/lib/services/cbuValidationService'
import type { Course, CBUValidationRule } from '@/lib/types'

function buildCourse(code: string, overrides?: Partial<Course>): Course {
  return {
    code,
    name: code,
    credits: 2,
    prereq: [],
    coreq: [],
    category: [],
    ...overrides,
  }
}

describe('CBU detection hierarchy', () => {
  it('prioritizes explicit metadata over prefixes', () => {
    const course = buildCourse('MATE-9999', { cbuArea: 'Pensamiento Científico' })
    expect(isCBUCourse(course, { ruleset: 'isis-2026-2' })).toBe(true)
  })

  it('uses ruleset-config prefixes when metadata is absent', () => {
    const course = buildCourse('CBCC-1177')
    expect(isCBUCourse(course, { ruleset: 'isis-2026-2' })).toBe(true)
  })

  it('uses legacy CBU prefix fallback only for legacy ruleset', () => {
    const legacyCourse = buildCourse('CBU-1234')
    const nonLegacyCourse = buildCourse('CBU-1234')

    expect(isCBUCourse(legacyCourse, { ruleset: 'isis-old' })).toBe(true)
    expect(isCBUCourse(nonLegacyCourse, { ruleset: 'test-2024' })).toBe(false)
  })

  it('keeps 2026 validation behavior with metadata and equivalent areas', () => {
    const rule: CBUValidationRule = {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
      equivalentAreas: [['Pensamiento Científico', 'Ciencia, Tecnología y Sociedad']],
    }

    const courses = new Map<string, Course>([
      ['CBCC-1177', buildCourse('CBCC-1177', { credits: 2, cbuArea: 'Pensamiento Científico' })],
      ['CBCO-XXXX', buildCourse('CBCO-XXXX', { credits: 2, cbuArea: 'Ciencia, Tecnología y Sociedad' })],
      ['CBCA-XXXX', buildCourse('CBCA-XXXX', { credits: 2, cbuArea: 'Pensamiento Científico' })],
      ['CBPC-XXXX', buildCourse('CBPC-XXXX', { credits: 2, cbuArea: 'Ciencia, Tecnología y Sociedad' })],
      ['CBU2-XXXX', buildCourse('CBU2-XXXX', { credits: 4, cbuArea: 'Define el Estudiante' })],
    ])

    const completed = new Set(Array.from(courses.keys()))

    const result = validateCBU(completed, courses, rule, { ruleset: 'isis-2026-2' })

    expect(result.isValid).toBe(true)
    expect(result.coursesCount).toBe(5)
    expect(result.creditsCount).toBe(12)
    expect(result.areasCount).toBe(2)
  })
})
