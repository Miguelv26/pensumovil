import { describe, expect, it } from 'vitest'

import { getCoursesDataset } from '@/lib/curriculum'
import {
  applyIsisInfraTransition,
  detectInfraScenario,
  guessSeen1404or3302,
  isBox3302OpenFor,
  scenarioApprovedCodes,
} from '@/lib/isisInfraTransition'

const oldCourses = getCoursesDataset('ingenieria', 'isis', 'courses-isis-old.json').courses
const codes = (courses: { code: string }[]) => new Set(courses.map(course => course.code))

describe('detectInfraScenario', () => {
  it('uses the infrastructure courses the student already approved', () => {
    expect(detectInfraScenario(new Set())).toBe(1)
    expect(detectInfraScenario(new Set(['ISIS-1304']))).toBe(2)
    expect(detectInfraScenario(new Set(['ISIS-1304', 'ISIS-2203']))).toBe(3)
  })
})

describe('ISIS-3302 box opening', () => {
  it('opens only in scenario 1 without ISIS-1404 or ISIS-3302 seen before the transition', () => {
    expect(isBox3302OpenFor(1, false)).toBe(true)
    expect(isBox3302OpenFor(1, true)).toBe(false)
    expect(isBox3302OpenFor(2, false)).toBe(false)
    expect(isBox3302OpenFor(3, false)).toBe(false)
  })

  it('guesses the answer from the approved courses before the questionnaire', () => {
    expect(guessSeen1404or3302(new Set())).toBe(false)
    expect(guessSeen1404or3302(new Set(['ISIS-1404']))).toBe(true)
    expect(guessSeen1404or3302(new Set(['ISIS-3302']))).toBe(true)
  })
})

describe('applyIsisInfraTransition', () => {
  it('scenario 1 replaces 1304, 2203 and 3204 with 1311, 2311 and 3311', () => {
    const result = applyIsisInfraTransition(oldCourses, 1, false)
    const resultCodes = codes(result)
    for (const code of ['ISIS-1311', 'ISIS-2311', 'ISIS-3311']) expect(resultCodes.has(code)).toBe(true)
    for (const code of ['ISIS-1304', 'ISIS-2203', 'ISIS-3204']) expect(resultCodes.has(code)).toBe(false)
    expect(result).toHaveLength(oldCourses.length)
  })

  it('scenario 2 keeps 1304 and adds 1311 and 2311', () => {
    const resultCodes = codes(applyIsisInfraTransition(oldCourses, 2, false))
    for (const code of ['ISIS-1304', 'ISIS-1311', 'ISIS-2311']) expect(resultCodes.has(code)).toBe(true)
    for (const code of ['ISIS-2203', 'ISIS-3204', 'ISIS-3311']) expect(resultCodes.has(code)).toBe(false)
  })

  it('scenario 3 keeps 1304 and 2203 and only replaces 3204 with 2311 (official rule: 1304 or 1311)', () => {
    const result = applyIsisInfraTransition(oldCourses, 3, false)
    const resultCodes = codes(result)
    for (const code of ['ISIS-1304', 'ISIS-2203', 'ISIS-2311']) expect(resultCodes.has(code)).toBe(true)
    expect(resultCodes.has('ISIS-3204')).toBe(false)
    expect(result.find(course => course.code === 'ISIS-2311')?.prereq).toEqual(['ISIS-1304'])
  })

  it('points prerequisites of other courses to the course that took the slot', () => {
    const result = applyIsisInfraTransition(oldCourses, 1, false)
    const allRefs = result.flatMap(course => [...course.prereq, ...course.coreq])
    for (const code of ['ISIS-1304', 'ISIS-2203', 'ISIS-3204']) expect(allRefs).not.toContain(code)
    expect(result.find(course => course.code === 'ISIS-3007')?.prereq).toContain('ISIS-3311')
  })

  it('keeps credits so the total does not change', () => {
    const total = (list: { credits: number }[]) => list.reduce((sum, course) => sum + course.credits, 0)
    for (const scenario of [1, 2, 3] as const) {
      expect(total(applyIsisInfraTransition(oldCourses, scenario, true))).toBe(total(oldCourses))
    }
  })

  it('notes the extra options of the ISIS-3302 box only when it is open', () => {
    const open = applyIsisInfraTransition(oldCourses, 1, true).find(course => course.code === 'ISIS-3302')
    const closed = applyIsisInfraTransition(oldCourses, 1, false).find(course => course.code === 'ISIS-3302')
    expect(open?.transitionNote).toContain('ISIS-3425')
    expect(closed?.transitionNote).toBeUndefined()
  })
})

describe('scenarioApprovedCodes', () => {
  it('fixes as approved the old courses each scenario says the student already took', () => {
    expect(scenarioApprovedCodes(1)).toEqual([])
    expect(scenarioApprovedCodes(2)).toEqual(['ISIS-1304'])
    expect(scenarioApprovedCodes(3)).toEqual(['ISIS-1304', 'ISIS-2203'])
  })

  it('explains in the course detail that those courses change from the panel', () => {
    const result = applyIsisInfraTransition(oldCourses, 3, false)
    for (const code of ['ISIS-1304', 'ISIS-2203']) {
      const course = result.find(item => item.code === code)
      expect(course?.transitionNote).toContain('escenario 3')
      expect(course?.transitionTitle).toContain('Transición DISC')
    }
  })
})

describe('ISIS-3302 box choice', () => {
  const codesOf = (courses: { code: string }[]) => courses.map(course => course.code)

  it('puts the chosen course in the ISIS-3302 slot, once', () => {
    const result = applyIsisInfraTransition(oldCourses, 1, true, 'ISIS-3211')
    const codes = codesOf(result)
    expect(codes).not.toContain('ISIS-3302')
    expect(codes.filter(code => code === 'ISIS-3211')).toHaveLength(1)
    const slot = result.find(course => course.code === 'ISIS-3211')
    expect(slot?.semester).toBe(oldCourses.find(course => course.code === 'ISIS-3302')?.semester)
    expect(slot?.prereq).toEqual(['ISIS-3510', 'ISIS-3311', 'ESCR-1102', 'LENG-2999'])
    expect(result).toHaveLength(oldCourses.length)
  })

  it('using ISIS-3710 for the box makes ISIS-3425 mandatory (one course fills one slot)', () => {
    const result = applyIsisInfraTransition(oldCourses, 1, true, 'ISIS-3710')
    const codes = codesOf(result)
    expect(codes.filter(code => code === 'ISIS-3710')).toHaveLength(1)
    expect(codes).not.toContain('ISIS-3302')
    const sisEmp = result.find(course => course.code === 'ISIS-3425')
    expect(sisEmp?.optionalGroup).toBeUndefined()
    expect(sisEmp?.transitionNote).toContain('obligatoria')
    // La caja y el par siguen siendo dos casillas de 3 creditos. En el pensum original el par
    // (ISIS-3425 o ISIS-3710) suma 6 en bruto pero vale 3; ahora son dos cursos obligatorios.
    const total = (list: { credits: number }[]) => list.reduce((sum, course) => sum + course.credits, 0)
    expect(total(result)).toBe(total(oldCourses) - 3)
    expect(result.filter(course => course.optionalGroup === 'web-empresarial')).toHaveLength(0)
  })

  it('using ISIS-3425 for the box makes ISIS-3710 mandatory', () => {
    const result = applyIsisInfraTransition(oldCourses, 1, true, 'ISIS-3425')
    expect(result.find(course => course.code === 'ISIS-3710')?.optionalGroup).toBeUndefined()
    expect(codesOf(result).filter(code => code === 'ISIS-3425')).toHaveLength(1)
  })

  it('ignores the choice when the box is closed', () => {
    const result = applyIsisInfraTransition(oldCourses, 1, false, 'ISIS-3710')
    expect(codesOf(result)).toContain('ISIS-3302')
    expect(result.find(course => course.code === 'ISIS-3425')?.optionalGroup).toBe('web-empresarial')
  })
})

describe('prerequisites of the new courses (official rules)', () => {
  it('ISIS-2311 waits for ISIS-1311 in scenario 1 and for ISIS-1304 in scenarios 2 and 3', () => {
    const prereqOf2311 = (scenario: 1 | 2 | 3) => applyIsisInfraTransition(oldCourses, scenario, false).find(course => course.code === 'ISIS-2311')?.prereq
    expect(prereqOf2311(1)).toEqual(['ISIS-1311'])
    expect(prereqOf2311(2)).toEqual(['ISIS-1304'])
    expect(prereqOf2311(3)).toEqual(['ISIS-1304'])
  })

  it('ISIS-2214 in the ISIS-3302 box asks for ISIS-2503, Escritura II and English only', () => {
    const slot = applyIsisInfraTransition(oldCourses, 1, true, 'ISIS-2214').find(course => course.code === 'ISIS-2214')
    expect(slot?.prereq).toEqual(['ISIS-2503', 'ESCR-1102', 'LENG-2999'])
  })
})
