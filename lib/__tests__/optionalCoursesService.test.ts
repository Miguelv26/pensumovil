import { describe, expect, it } from 'vitest'

import {
  filterAvailableCLEs,
  filterAvailableCientificas,
  filterAvailableElectivas,
} from '@/lib/services/optionalCoursesService'
import { createCurriculumConfig } from '@/lib/curriculumConfig'
import type { Course } from '@/lib/types'

function buildCourse(code: string, metadata?: Partial<Course>): Course {
  return {
    code,
    name: code,
    credits: 3,
    prereq: [],
    coreq: [],
    category: [],
    ...metadata,
  }
}

describe('optionalCoursesService classification', () => {
  it('prioritizes explicit optionalType metadata over code prefix', () => {
    const courses: Course[] = [
      buildCourse('CUSTOM-001', { optionalType: 'cle' }),
      buildCourse('CLE-1'),
    ]

    const result = filterAvailableCLEs(courses)
    expect(result.map(c => c.code)).toEqual(['CUSTOM-001', 'CLE-1'])
  })

  it('supports metadata classification via category', () => {
    const courses: Course[] = [
      buildCourse('X-100', { category: 'professional-elective' }),
      buildCourse('X-200', { category: 'scientific-elective' }),
    ]

    const prof = filterAvailableElectivas(courses)
    const cien = filterAvailableCientificas(courses)

    expect(prof.map(c => c.code)).toEqual(['X-100'])
    expect(cien.map(c => c.code)).toEqual(['X-200'])
  })

  it('uses ruleset-config prefixes when metadata is absent', () => {
    const config = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
      ruleset: 'isis-2025',
    })

    const courses: Course[] = [
      buildCourse('ELEC-PROF-1'),
      buildCourse('ELEC-CIEN-1'),
      buildCourse('CLE-1'),
    ]

    expect(filterAvailableElectivas(courses, config).map(c => c.code)).toEqual(['ELEC-PROF-1'])
    expect(filterAvailableCientificas(courses, config).map(c => c.code)).toEqual(['ELEC-CIEN-1'])
    expect(filterAvailableCLEs(courses, config).map(c => c.code)).toEqual(['CLE-1'])
  })

  it('keeps controlled legacy fallback compatibility when config is not provided', () => {
    const courses: Course[] = [
      buildCourse('EP-1'),
      buildCourse('ELEC-CIEN-2'),
      buildCourse('CLE-2'),
    ]

    expect(filterAvailableElectivas(courses).map(c => c.code)).toEqual(['EP-1'])
    expect(filterAvailableCientificas(courses).map(c => c.code)).toEqual(['ELEC-CIEN-2'])
    expect(filterAvailableCLEs(courses).map(c => c.code)).toEqual(['CLE-2'])
  })
})
