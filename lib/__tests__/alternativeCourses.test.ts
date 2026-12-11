import { describe, expect, it } from 'vitest'

import { alternativeGroupOf, findUncountedAlternatives } from '@/lib/alternativeCourses'
import { getCoursesDataset } from '@/lib/curriculum'
import type { Course } from '@/lib/types'

const course = (code: string, credits: number, extra: Partial<Course> = {}): Course => ({
  code, name: code, credits, prereq: [], coreq: [], semester: 1, ...extra,
})

describe('alternativeGroupOf', () => {
  it('recognizes the web-empresarial pair and the groups the transition marks', () => {
    expect(alternativeGroupOf(course('ISIS-3425', 3, { optionalGroup: 'web-empresarial' }))).toBe('web-empresarial')
    expect(alternativeGroupOf(course('CCOM-1100', 3, { alternativeGroup: 'comunicacion' }))).toBe('comunicacion')
    // Las electivas cientificas son dos cupos obligatorios, no "una de las dos".
    expect(alternativeGroupOf(course('ELEC-CIEN-1', 3, { optionalGroup: 'electiva-cientifica' }))).toBeUndefined()
  })
})

describe('findUncountedAlternatives', () => {
  it('counts only one course of the ISIS-3425 / ISIS-3710 pair', () => {
    const old = getCoursesDataset('ingenieria', 'isis', 'courses-isis-old.json').courses
    const uncounted = findUncountedAlternatives(old)
    expect(uncounted.size).toBe(1)
    expect(['ISIS-3425', 'ISIS-3710']).toContain(Array.from(uncounted)[0])
    // Sin la que no cuenta, el pensum antiguo suma los 134 de la carrera.
    const total = old.filter(item => !uncounted.has(item.code)).reduce((sum, item) => sum + item.credits, 0)
    expect(total).toBe(134)
  })

  it('counts the bigger option when none is approved, and the approved one otherwise', () => {
    const options = [
      course('ESCR-1102', 2, { alternativeGroup: 'comunicacion' }),
      course('CCOM-1100', 3, { alternativeGroup: 'comunicacion' }),
    ]
    expect(Array.from(findUncountedAlternatives(options))).toEqual(['ESCR-1102'])
    expect(Array.from(findUncountedAlternatives(options, new Set(['ESCR-1102'])))).toEqual(['CCOM-1100'])
  })

  it('ignores groups with a single course', () => {
    expect(findUncountedAlternatives([course('ISIS-3425', 3, { optionalGroup: 'web-empresarial' })]).size).toBe(0)
  })
})
