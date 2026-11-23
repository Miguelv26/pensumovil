import { describe, expect, it } from 'vitest'
import rulesData from '@/data/referencias/reglas-electivas.json'
import { loadAllCoursesFromCatalog } from '@/lib/careerCatalogResolver'
import { describeAcceptedCourses, getElectiveSlotRule, type ElectiveSlotRule } from '@/lib/electiveSlotRules'
import type { Course } from '@/lib/types'

const course = (code: string, extra: Partial<Course> = {}): Course => ({
  code,
  name: code,
  credits: 3,
  prereq: [],
  coreq: [],
  semester: 1,
  ...extra,
})

describe('datos de reglas de electivas', () => {
  const datasets = loadAllCoursesFromCatalog()
  const careers = (rulesData as { carreras: Record<string, ElectiveSlotRule[]> }).carreras

  for (const [careerKey, rules] of Object.entries(careers)) {
    it(`${careerKey}: cada regla apunta a casillas de algún pensum de la carrera`, () => {
      const codes = new Set(
        Object.entries(datasets)
          .filter(([key]) => key.startsWith(`${careerKey}/`))
          .flatMap(([, dataset]) => dataset.courses.map(c => c.code))
      )
      expect(codes.size, `no hay pensums registrados para ${careerKey}`).toBeGreaterThan(0)
      for (const rule of rules) {
        expect(rule.casillas.some(code => codes.has(code)), rule.casillas.join(', ')).toBe(true)
        expect(rule.creditos).toBeGreaterThan(0)
        const { lista, prefijos } = rule.acepta
        expect(Boolean(lista?.length || prefijos?.length), rule.casillas.join(', ')).toBe(true)
      }
    })
  }
})

describe('getElectiveSlotRule', () => {
  it('encuentra la regla de la casilla en su carrera', () => {
    const rule = getElectiveSlotRule('ingenieria', 'isis', course('EP-1'))
    expect(rule?.acepta.nivelMinimo).toBe(2000)
    expect(rule?.acepta.prefijos).toContain('ISIS')
  })

  it('la misma casilla en otra carrera no tiene la regla', () => {
    expect(getElectiveSlotRule('ingenieria', 'iqui', course('EP-1'))).toBeNull()
  })

  it('cualquier casilla de libre elección acepta cualquier curso', () => {
    const rule = getElectiveSlotRule('ciencias', 'fisica', course('CLE-1', { generalEducationTag: 'cle' }))
    expect(rule && describeAcceptedCourses(rule)).toBe('Cualquier curso con créditos.')
  })

  it('un curso normal no tiene regla', () => {
    expect(getElectiveSlotRule('ingenieria', 'isis', course('ISIS-1221'))).toBeNull()
  })
})

describe('describeAcceptedCourses', () => {
  const rule = (acepta: ElectiveSlotRule['acepta']): ElectiveSlotRule => ({ casillas: ['X-1'], creditos: 3, acepta })

  it('describe prefijos con nivel mínimo y listas', () => {
    expect(describeAcceptedCourses(rule({ prefijos: ['ISIS', 'MISW'], nivelMinimo: 2000 }))).toBe('Cursos ISIS o MISW de nivel 2000 o superior.')
    expect(describeAcceptedCourses(rule({ lista: ['ICYA-3801', 'ICYA-3802'] }))).toBe('Uno de: ICYA-3801, ICYA-3802.')
    expect(describeAcceptedCourses(rule({ prefijos: ['FISI'], lista: ['MATE-1201'] }))).toBe('Cursos FISI. También: MATE-1201.')
  })
})
