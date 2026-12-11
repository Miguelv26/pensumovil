import { describe, expect, it } from 'vitest'

import { balanceAutoCreditOverloads } from '@/lib/autoCreditBalance'
import { getCoursesDataset } from '@/lib/curriculum'
import { applyIsisInfraTransition } from '@/lib/isisInfraTransition'
import type { Course } from '@/lib/types'

const course = (code: string, semester: number, credits: number, prereq: string[] = []): Course => ({
  code,
  name: code,
  credits,
  prereq,
  coreq: [],
  semester,
})

const load = (courses: Course[], semester: number) =>
  courses.filter(item => item.semester === semester).reduce((sum, item) => sum + item.credits, 0)

const cap20 = () => 20
const countsAll = () => true

describe('balanceAutoCreditOverloads', () => {
  it('moves a course to a nearby semester with room when an automatic change overloads one', () => {
    const official = [course('A', 1, 10), course('B', 1, 10), course('C', 2, 10)]
    const adjusted = [course('A', 1, 10), course('B', 1, 10), course('C', 2, 10), course('X', 1, 3)]

    const result = balanceAutoCreditOverloads({ officialCourses: official, courses: adjusted, normalCap: cap20, countsTowardCap: countsAll })

    expect(load(result, 1)).toBeLessThanOrEqual(20)
    expect(load(result, 2)).toBeLessThanOrEqual(20)
  })

  it('does not touch a semester the official pensum already has over the cap', () => {
    const official = [course('A', 1, 12), course('B', 1, 10), course('C', 2, 3)]

    const result = balanceAutoCreditOverloads({ officialCourses: official, courses: [...official], normalCap: cap20, countsTowardCap: countsAll })

    expect(load(result, 1)).toBe(22)
  })

  it('never moves a course before its prerequisite or after a course that needs it', () => {
    const official = [course('P', 1, 10), course('A', 2, 10), course('D', 3, 10, ['A'])]
    const adjusted = [...official, course('X', 2, 12, ['P'])]

    const result = balanceAutoCreditOverloads({ officialCourses: official, courses: adjusted, normalCap: cap20, countsTowardCap: countsAll })
    const semesterOf = new Map(result.map(item => [item.code, item.semester ?? 0]))

    for (const item of result) {
      for (const prereq of item.prereq) expect(semesterOf.get(prereq)!).toBeLessThan(semesterOf.get(item.code)!)
    }
  })

  it('returns the same list when nothing needs to move', () => {
    const official = [course('A', 1, 10), course('B', 2, 10)]
    expect(balanceAutoCreditOverloads({ officialCourses: official, courses: official, normalCap: cap20, countsTowardCap: countsAll })).toBe(official)
  })

  it('keeps the old ISIS pensum at 20 credits or less in every infrastructure scenario', () => {
    const official = getCoursesDataset('ingenieria', 'isis', 'courses-isis-old.json').courses
    const counts = (item: Course) => !item.code.startsWith('LENG-')

    for (const scenario of [1, 2, 3] as const) {
      const adjusted = applyIsisInfraTransition(official, scenario, scenario === 1)
      const result = balanceAutoCreditOverloads({ officialCourses: official, courses: adjusted, normalCap: cap20, countsTowardCap: counts })
      const semesterOf = new Map(result.map(item => [item.code, item.semester ?? 0]))

      for (const semester of new Set(semesterOf.values())) {
        const total = result.filter(item => item.semester === semester && counts(item)).reduce((sum, item) => sum + item.credits, 0)
        expect(total, `escenario ${scenario}, semestre ${semester}`).toBeLessThanOrEqual(20)
      }
      for (const item of result) {
        for (const prereq of item.prereq) {
          if (semesterOf.has(prereq)) expect(semesterOf.get(prereq)!, `${prereq} antes de ${item.code}`).toBeLessThan(semesterOf.get(item.code)!)
        }
      }
    }
  })
})
