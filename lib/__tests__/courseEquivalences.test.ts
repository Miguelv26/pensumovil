import { describe, expect, it } from 'vitest'
import {
  getAllCourseEquivalences,
  getEquivalentCodes,
  getNewerCodes,
  getPreviousCodes,
  isCompletedByEquivalence,
} from '@/lib/courseEquivalences'
import { createOfficialPrereqContext, evaluateOfficialPrerequisite, parseOfficialPrerequisite } from '@/lib/officialPrerequisites'
import { searchCourses } from '@/lib/courseSearch'
import type { Course } from '@/lib/types'

const CODE = /^[A-Z]{4}-\d{4}$/

describe('datos de equivalencias', () => {
  it('cada regla tiene códigos válidos y un modo conocido', () => {
    const rules = getAllCourseEquivalences()
    expect(rules.length).toBeGreaterThan(0)
    for (const rule of rules) {
      expect(rule.nuevo, JSON.stringify(rule)).toMatch(CODE)
      expect(rule.viejos.length, rule.nuevo).toBeGreaterThan(0)
      rule.viejos.forEach(old => expect(old, rule.nuevo).toMatch(CODE))
      expect(rule.viejos, rule.nuevo).not.toContain(rule.nuevo)
      expect(['todos', 'cualquiera']).toContain(rule.modo)
    }
  })
})

describe('consultas', () => {
  it('encuentra el código anterior y el nuevo en ambos sentidos', () => {
    expect(getPreviousCodes('CCDE-1101').map(rule => rule.viejos)).toEqual([['DERE-1300']])
    expect(getNewerCodes('DERE-1300').map(rule => rule.nuevo)).toEqual(['CCDE-1101'])
    expect(getEquivalentCodes('CCDE-1101')).toEqual(['DERE-1300'])
    expect(getEquivalentCodes('DERE-1300')).toEqual(['CCDE-1101'])
    expect(getEquivalentCodes('ZZZZ-0000')).toEqual([])
  })
})

describe('isCompletedByEquivalence', () => {
  const completed = (codes: string[]) => (code: string) => codes.includes(code)

  it('modo cualquiera: cuenta en ambos sentidos', () => {
    expect(isCompletedByEquivalence('CCDE-1101', completed(['DERE-1300']))).toBe(true)
    expect(isCompletedByEquivalence('DERE-1300', completed(['CCDE-1101']))).toBe(true)
  })

  it('modo todos: el nuevo necesita todos los viejos, y cada viejo cuenta con el nuevo', () => {
    expect(isCompletedByEquivalence('CCOM-1100', completed(['ESCR-1101']))).toBe(false)
    expect(isCompletedByEquivalence('CCOM-1100', completed(['ESCR-1101', 'ESCR-1102']))).toBe(true)
    expect(isCompletedByEquivalence('ESCR-1102', completed(['CCOM-1100']))).toBe(true)
  })

  it('las equivalencias por confirmar no cuentan', () => {
    const pending = getAllCourseEquivalences().find(rule => rule.porConfirmar)
    expect(pending).toBeTruthy()
    expect(isCompletedByEquivalence(pending!.nuevo, completed(pending!.viejos))).toBe(false)
  })
})

describe('regla oficial con equivalencias', () => {
  it('un código viejo de la regla se cumple con su equivalente del pensum', () => {
    const pensum: Course[] = [{ code: 'CCDE-1101', name: 'Constitución', credits: 3, prereq: [], coreq: [], semester: 1 }]
    const context = createOfficialPrereqContext(new Map(pensum.map(c => [c.code, c])), new Set(['CCDE-1101']))
    expect(evaluateOfficialPrerequisite(parseOfficialPrerequisite('DERE 1300')!, context)).toBe(true)
  })
})

describe('búsqueda por código anterior', () => {
  const entries = [
    { code: 'CCDE-1101', name: 'Constitución y Democracia', aliases: ['DERE-1300'] },
    { code: 'ISIS-1221', name: 'Introducción a la Programación' },
  ]

  it('encuentra el curso por su código anterior y dice cuál coincidió', () => {
    const [match] = searchCourses(entries, 'dere1300')
    expect(match.entry.code).toBe('CCDE-1101')
    expect(match.matchedAlias).toBe('DERE-1300')
  })

  it('si coincide el código o el nombre, no marca el alias', () => {
    expect(searchCourses(entries, 'CCDE')[0].matchedAlias).toBeUndefined()
    expect(searchCourses(entries, 'constitución')[0].matchedAlias).toBeUndefined()
  })
})
