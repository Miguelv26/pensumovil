import { describe, expect, it } from 'vitest'

import {
  applyReformTransitionLayer,
  cbuCourseTypeOptions,
  createEmptyTransitionChoices,
  currentCbuCourseType,
  TRANSITION_CLE_CODE,
  withCbuCourseType,
  withTransitionCandidates,
  describeTransitionSteps,
  evaluateReformTransition,
  findColombiaCommonCode,
  isCommunicationToggleBlocked,
  isTransitionApplicable,
  type TransitionChoices,
} from '@/lib/generalEducationTransition'
import { getGeneralEducationComplianceOptions, CAREER_GENERAL_EDUCATION_COMPLIANCE } from '@/lib/generaleducationrequirements'
import { loadAllCoursesFromCatalog } from '@/lib/careerCatalogResolver'
import type { Course, GeneralEducationTag } from '@/lib/types'

const ge = (code: string, credits: number, tag: GeneralEducationTag): Course => ({
  code, name: code, credits, prereq: [], coreq: [], semester: 1, category: ['Educación General'], generalEducationTag: tag,
})

// Pensum antiguo tipo ISIS: Escritura I/II + 7 CBU de 2 creditos.
const LEGACY: Course[] = [
  ge('ESCR-1101', 2, 'espanol-escritura'),
  ge('ESCR-1102', 2, 'espanol-escritura'),
  ge('CBCC-1177', 2, 'cbu-colombia'),
  ge('CBCO-XXXX', 2, 'cbu-colombia'),
  ge('CBCA-XXXX', 2, 'cbu-cultura-artes-humanidades'),
  ge('CBPC-XXXX', 2, 'cbu-pensamiento-cientifico'),
  ge('CBU1-XXXX', 2, 'cbu-libre'),
  ge('CBU2-XXXX', 2, 'cbu-libre'),
  ge('CBU3-XXXX', 2, 'cbu-libre'),
]

function evaluate(completed: string[], choices: Partial<TransitionChoices> = {}, approvedCredits = 0) {
  return evaluateReformTransition({
    pensumCourses: LEGACY,
    completedCodes: new Set(completed),
    choices: { ...createEmptyTransitionChoices(), ...choices },
    approvedCredits,
  })
}

const ESCRITURA = ['ESCR-1101', 'ESCR-1102']

describe('Tabla 1: con el común de Colombia (CBCC) aprobado', () => {
  it.each([
    // [CBU aprobados además de CBCC, CBU nuevos, total CBU, créditos CBU, CLE adicional]
    [[], 4, 5, 14, 0],
    [['CBCA-XXXX'], 3, 5, 13, 1],
    [['CBCA-XXXX', 'CBPC-XXXX'], 2, 5, 12, 2],
    [['CBCA-XXXX', 'CBPC-XXXX', 'CBCO-XXXX'], 2, 6, 14, 0],
  ])('CBCC + %j → %i CBU nuevos, %i CBU, %i créditos, %i CLE extra', (extra, newCbus, total, credits, cle) => {
    const result = evaluate([...ESCRITURA, 'CBCC-1177', ...extra])
    expect(result.plan.newCbus).toBe(newCbus)
    expect(result.plan.projectedCbuCount).toBe(total)
    expect(result.plan.projectedCbuCredits).toBe(credits)
    expect(result.plan.extraCleCredits).toBe(cle)
    expect(result.plan.needsColombia).toBe(false)
  })

  it('is case #1 while the CBU rules are not met', () => {
    expect(evaluate([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX']).caseNumber).toBe(1)
  })
})

describe('Tabla 2: sin el común de Colombia', () => {
  it.each([
    // [CBU aprobados, CBU nuevos (sin Colombia), total CBU, créditos CBU, CLE extra, créditos sobrantes]
    [[], 4, 5, 15, 0, 1],
    [['CBCA-XXXX'], 3, 5, 14, 0, 0],
    [['CBCA-XXXX', 'CBPC-XXXX'], 2, 5, 13, 1, 0],
    [['CBCA-XXXX', 'CBPC-XXXX', 'CBCO-XXXX'], 1, 5, 12, 2, 0],
    [['CBCA-XXXX', 'CBPC-XXXX', 'CBCO-XXXX', 'CBU1-XXXX'], 1, 6, 14, 0, 0],
    [['CBCA-XXXX', 'CBPC-XXXX', 'CBCO-XXXX', 'CBU1-XXXX', 'CBU2-XXXX'], 0, 6, 13, 1, 0],
  ])('%j → %i CBU nuevos + Colombia, %i CBU, %i créditos, %i CLE extra', (approved, newCbus, total, credits, cle, surplus) => {
    const result = evaluate([...ESCRITURA, ...approved])
    expect(result.plan.needsColombia).toBe(true)
    expect(result.plan.newCbus).toBe(newCbus)
    expect(result.plan.projectedCbuCount).toBe(total)
    expect(result.plan.projectedCbuCredits).toBe(credits)
    expect(result.plan.extraCleCredits).toBe(cle)
    expect(result.plan.surplusCredits).toBe(surplus)
    expect(result.caseNumber).toBe(2)
  })
})

describe('Tabla 3: 5 CBU aprobados pero sin 12 créditos o sin 2 áreas', () => {
  it('needs one more CBU and it must open a second area', () => {
    // 5 CBU (10 créditos) todos en Colombia: CBCC + CBCO + 3 libres elegidos como Colombia.
    const result = evaluate(
      [...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX', 'CBU1-XXXX', 'CBU2-XXXX', 'CBU3-XXXX'],
      { cbuArea: { 'CBU1-XXXX': 'colombia', 'CBU2-XXXX': 'colombia', 'CBU3-XXXX': 'colombia' } },
    )
    expect(result.caseNumber).toBe(3)
    expect(result.plan.newCbus).toBe(1)
    expect(result.plan.newAreasNeeded).toBe(1)
    expect(result.plan.projectedCbuCredits).toBe(13)
    expect(result.plan.extraCleCredits).toBe(1)
  })
})

describe('quiz oficial: CBU + CLE adicional completan 14 créditos', () => {
  // Formula del quiz (noestassolo.virtual.uniandes.edu.co/quiz-educacion-general): con n CBU antiguos
  // de 2 cr y el común de Colombia de A créditos, faltan D = 14 - 2n - A: floor(D/3) CBU nuevos de
  // 3 cr y el resto en CLE. No depende del curso de comunicación.
  const OLD_CBUS = ['CBCA-XXXX', 'CBPC-XXXX', 'CBCO-XXXX', 'CBU1-XXXX', 'CBU2-XXXX']
  const quiz = (n: number, colombiaCredits: number) => {
    const missing = 14 - 2 * n - colombiaCredits
    const newCbus = Math.max(Math.floor(missing / 3), 0)
    return { newCbus, cle: Math.max(0, missing - 3 * newCbus) }
  }

  it.each([
    ['Escritura I y II', ESCRITURA, {}],
    ['Escritura I y Pensar, Comunicar y Colaborar', ['ESCR-1101'], {}],
    ['Escritura I y Escritura II en 2026-20', ['ESCR-1101'], { escritura2026: true }],
    ['solo Pensar, Comunicar y Colaborar', [], {}],
  ] as const)('matches the quiz with %s', (_label, communication, choices) => {
    for (let n = 1; n <= OLD_CBUS.length; n += 1) {
      // Común de Colombia aprobado (CBCC-1177, 2 cr) o pendiente (se planea el de 3 cr).
      for (const colombia of [true, false]) {
        const completed = [...communication, ...OLD_CBUS.slice(0, n), ...(colombia ? ['CBCC-1177'] : [])]
        const { plan } = evaluate(completed, choices)
        const expected = quiz(n, colombia ? 2 : 3)
        expect({ n, colombia, newCbus: plan.newCbus, cle: plan.extraCleCredits }).toEqual({ n, colombia, newCbus: expected.newCbus, cle: expected.cle })
      }
    }
  })

  it('never asks for more than 2 extra CLE credits', () => {
    for (let n = 0; n <= OLD_CBUS.length; n += 1) {
      for (const colombia of [true, false]) {
        const { plan } = evaluate([...OLD_CBUS.slice(0, n), ...(colombia ? ['CBCC-1177'] : [])])
        expect(plan.extraCleCredits).toBeLessThanOrEqual(2)
      }
    }
  })
})

describe('casos de comunicación', () => {
  it('case #4: Escritura I approved, II pending', () => {
    const result = evaluate(['ESCR-1101', 'CBCC-1177'])
    expect(result.caseNumber).toBe(4)
    expect(result.cbuCase).toBe(1)
    expect(result.plan.communication).toBe('escritura-2-or-pcc')
    // CBCC + 4 CBU nuevos = 14: no hace falta CLE adicional.
    expect(result.plan.projectedCbuCredits).toBe(14)
    expect(result.plan.extraCleCredits).toBe(0)
    expect(result.plan.surplusCredits).toBe(0)
  })

  it('case #4 with Escritura II in 2026-20 plans Escritura II', () => {
    const result = evaluate(['ESCR-1101', 'CBCC-1177'], { escritura2026: true })
    expect(result.plan.communication).toBe('escritura-2')
  })

  it('case #5: no Escritura approved, plans Pensar, Comunicar y Colaborar', () => {
    const result = evaluate(['CBCC-1177'])
    expect(result.caseNumber).toBe(5)
    expect(result.plan.communication).toBe('pcc')
    // CBCC + 4 nuevos = 14 entre CBU y CLE adicional, como en el quiz: no hace falta CLE extra.
    expect(result.plan.extraCleCredits).toBe(0)
  })
})

describe('reglas generales', () => {
  it('is complete with Escritura and the 7 old CBUs (14 credits of CBU)', () => {
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX', 'CBCA-XXXX', 'CBPC-XXXX', 'CBU1-XXXX', 'CBU2-XXXX', 'CBU3-XXXX'])
    expect(result.complete).toBe(true)
    expect(result.caseNumber).toBeNull()
    expect(describeTransitionSteps(result)).toEqual([])
  })

  it('still needs extra CLE when the CBU rules are met but CBU is under 14 credits', () => {
    // 6 CBU antiguos = 12 créditos.
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX', 'CBCA-XXXX', 'CBPC-XXXX', 'CBU1-XXXX', 'CBU2-XXXX'])
    expect(result.cbuCase).toBeNull()
    expect(result.complete).toBe(false)
    expect(result.plan.newCbus).toBe(0)
    expect(result.plan.extraCleCredits).toBe(2)
  })

  it('counts a CBU marked as new (2026-20 or later) with 3 credits', () => {
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX'], { cbuKind: { 'CBCA-XXXX': 'nuevo' } })
    expect(result.approved.cbuCredits).toBe(5)
  })

  it('treats Pensamiento Científico and CTS as the same area and ignores free CBUs without area', () => {
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBPC-XXXX', 'CBU1-XXXX'])
    expect(result.approved.areas).toEqual(['ciencia'])
    expect(result.approved.cbusWithoutArea).toEqual(['CBU1-XXXX'])
    expect(result.rules.find(rule => rule.key === 'cbu-areas')?.detail).toContain('CBU1-XXXX')

    const withCts = evaluate([...ESCRITURA, 'CBCC-1177', 'CBPC-XXXX', 'CBU1-XXXX'], withCbuCourseType(createEmptyTransitionChoices(), 'CBU1-XXXX', 'CBUT'))
    expect(withCts.approved.areas).toEqual(['ciencia'])
    expect(withCts.approved.cbuCredits).toBe(2 + 2 + 3)
  })

  it('counts the CLE adicional once it is approved', () => {
    // 6 CBU antiguos = 12: con 2 créditos de CLE adicional aprobados se cumple.
    const completed = [...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX', 'CBCA-XXXX', 'CBPC-XXXX', 'CBU1-XXXX', 'CBU2-XXXX']
    expect(evaluate(completed).complete).toBe(false)
    const result = evaluate([...completed, TRANSITION_CLE_CODE])
    expect(result.rules.find(rule => rule.key === 'cbu-plus-cle')).toMatchObject({ met: true, completed: 14 })
    expect(result.complete).toBe(true)
  })

  it('decides tipo E / Épsilon from the answer, or from approved credits until answered', () => {
    expect(evaluate([], {}, 120).epsilon).toEqual({ applies: true, answered: false })
    expect(evaluate([], { had100Credits: false }, 120).epsilon).toEqual({ applies: false, answered: true })
    expect(evaluate([], {}, 40).epsilon.applies).toBe(false)
  })

  it('describes the pending steps', () => {
    const result = evaluate(['ESCR-1101', 'CBCC-1177', 'CBCA-XXXX'])
    const steps = describeTransitionSteps(result)
    expect(steps[0]).toContain('Escritura Universitaria II')
    expect(steps.some(step => step.includes('3 CBU nuevos') && step.includes('área que aún no tienes') && step.includes('CBUT'))).toBe(true)
    // 13 créditos de CBU (CBCC + CBCA + 3 nuevos) → 1 de CLE extra para llegar a 14.
    expect(steps.some(step => step.includes('1 crédito de CLE adicional'))).toBe(true)
    expect(result.rules.find(rule => rule.key === 'cbu-plus-cle')?.detail).toContain('llegarías a 13')

    const withCle = describeTransitionSteps(evaluate([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX']))
    expect(withCle.some(step => step.includes('1 crédito de CLE adicional'))).toBe(true)
  })

  it('never offers Colombia as the area of a new CBU', () => {
    // Solo tiene el área Colombia (CBCO): el CBU nuevo puede ser CBUH o CBUT.
    const steps = describeTransitionSteps(evaluate([...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX']))
    const cbuStep = steps.find(step => step.includes('CBU nuevo'))
    expect(cbuStep).toContain('CBUH')
    expect(cbuStep).toContain('CBUT')
    expect(cbuStep).not.toContain('Colombia')
  })
})

describe('curso con el que se cumplió un CBU', () => {
  const course = (code: string) => LEGACY.find(item => item.code === code) as Course

  it('offers the old and new courses that fit each slot', () => {
    expect(cbuCourseTypeOptions(course('CBCA-XXXX'))).toEqual(['CBCA', 'CBUH'])
    expect(cbuCourseTypeOptions(course('CBPC-XXXX'))).toEqual(['CBPC', 'CBUT'])
    expect(cbuCourseTypeOptions(course('CBCO-XXXX'))).toEqual(['CBCO', 'CBUH', 'CBUT'])
    expect(cbuCourseTypeOptions(course('CBU1-XXXX'))).toEqual(['CBCA', 'CBPC', 'CBCO', 'CBUH', 'CBUT'])
    const virtualCbu = withTransitionCandidates(LEGACY).find(item => item.code === 'CBU-NUEVO-1') as Course
    expect(cbuCourseTypeOptions(virtualCbu)).toEqual(['CBUH', 'CBUT'])
  })

  it('sets credits and area from the course type', () => {
    const choices = withCbuCourseType(createEmptyTransitionChoices(), 'CBCO-XXXX', 'CBUH')
    expect(choices.cbuKind['CBCO-XXXX']).toBe('nuevo')
    expect(currentCbuCourseType(course('CBCO-XXXX'), choices)).toBe('CBUH')
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX'], choices)
    expect(result.approved.cbuCredits).toBe(2 + 3)
    expect(result.approved.areas).toEqual(['cultura-artes-humanidades'])

    // Volver al antiguo deja el cupo como CBCO de 2 créditos.
    const back = withCbuCourseType(choices, 'CBCO-XXXX', 'CBCO')
    expect(back.cbuKind['CBCO-XXXX']).toBeUndefined()
    expect(currentCbuCourseType(course('CBCO-XXXX'), back)).toBe('CBCO')
  })

  it('does not count Colombia as the area of a new CBU', () => {
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX'], { cbuKind: { 'CBCO-XXXX': 'nuevo' } })
    expect(result.approved.areas).toEqual([])
    expect(result.approved.cbusWithoutArea).toEqual(['CBCO-XXXX'])
    expect(currentCbuCourseType(course('CBCO-XXXX'), { ...createEmptyTransitionChoices(), cbuKind: { 'CBCO-XXXX': 'nuevo' } })).toBeNull()
  })
})

describe('catálogo: todo pensum antiguo se puede evaluar', () => {
  const datasets = loadAllCoursesFromCatalog()
  const DATASET_RULESETS: Record<string, string> = {
    'ingenieria/isis/courses-isis-2025.json': 'isis-2025',
    'ingenieria/isis/courses-isis-old.json': 'isis-old',
    'ingenieria/iqui/iqui_2021.json': 'iqui-2021',
    'ingenieria/iqui/iqui_2025_diferencial.json': 'iqui-2025-diferencial',
    'ingenieria/iqui/iqui_2025_precalculo.json': 'iqui-2025-precalculo',
  }

  it('maps every legacy ruleset to a dataset in this test', () => {
    const legacyRulesets = Object.entries(CAREER_GENERAL_EDUCATION_COMPLIANCE)
      .filter(([, options]) => isTransitionApplicable(options))
      .map(([ruleset]) => ruleset)
      .sort()
    expect(Object.values(DATASET_RULESETS).sort()).toEqual(legacyRulesets)
  })

  it.each(Object.entries(DATASET_RULESETS))('%s has one common Colombia course and both Escritura courses', (key, ruleset) => {
    const dataset = datasets[key]
    expect(dataset, `dataset ${key} no encontrado`).toBeTruthy()
    expect(isTransitionApplicable(getGeneralEducationComplianceOptions(ruleset))).toBe(true)
    expect(findColombiaCommonCode(dataset.courses)).not.toBeNull()
    expect(dataset.courses.some(course => course.code === 'ESCR-1101')).toBe(true)
    expect(dataset.courses.some(course => course.code === 'ESCR-1102')).toBe(true)
  })
})

describe('capa del mapa', () => {
  // Pensum antiguo con una materia que pide Escritura II (como ISIS-1511 en ISIS 2025).
  const PENSUM: Course[] = [...LEGACY, { code: 'ISIS-1511', name: 'Bases de datos', credits: 3, prereq: ['ESCR-1102'], coreq: [], semester: 3 }]

  function layer(completed: string[], choices: Partial<TransitionChoices> = {}) {
    const candidates = withTransitionCandidates(PENSUM)
    const fullChoices = { ...createEmptyTransitionChoices(), ...choices }
    const completedCodes = new Set(completed)
    const evaluation = evaluateReformTransition({ pensumCourses: candidates, completedCodes, choices: fullChoices, approvedCredits: 0 })
    const courses = applyReformTransitionLayer(candidates, evaluation, completedCodes, fullChoices)
    return { evaluation, courses, byCode: new Map(courses.map(course => [course.code, course])) }
  }

  it('with only Escritura I shows both Escritura II and Pensar, Comunicar y Colaborar', () => {
    const { byCode } = layer(['ESCR-1101'])
    expect(byCode.get('ESCR-1102')).toMatchObject({ credits: 2 })
    expect(byCode.get('ESCR-1102')?.transitionStatus).toBeUndefined()
    expect(byCode.get('CCOM-1100')).toMatchObject({ credits: 3, transitionStatus: 'added', excludeFromSemesterCompletion: true })
  })

  it('with Escritura II shows Pensar, Comunicar y Colaborar as not needed', () => {
    for (const completed of [['ESCR-1102'], ['ESCR-1101', 'ESCR-1102']]) {
      const { byCode } = layer(completed)
      expect(byCode.get('CCOM-1100')).toMatchObject({ credits: 0, transitionStatus: 'not-needed' })
    }
  })

  it('with nothing marked keeps the Escrituras and shows Pensar, Comunicar y Colaborar as not needed', () => {
    const { byCode } = layer([])
    for (const code of ['ESCR-1101', 'ESCR-1102']) {
      expect(byCode.get(code)).toMatchObject({ credits: 2 })
      expect(byCode.get(code)?.transitionStatus).toBeUndefined()
    }
    expect(byCode.get('CCOM-1100')).toMatchObject({ credits: 0, transitionStatus: 'not-needed' })
    // Sigue pidiendo Escritura II: nada se reemplazo todavia.
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['ESCR-1102'])
  })

  it('keeps the pending Escrituras as not needed once Pensar, Comunicar y Colaborar is approved', () => {
    const { byCode } = layer(['CCOM-1100'])
    for (const code of ['ESCR-1101', 'ESCR-1102']) {
      expect(byCode.get(code)).toMatchObject({ credits: 0, transitionStatus: 'not-needed' })
    }
    expect(byCode.get('CCOM-1100')).toMatchObject({ transitionStatus: 'added' })
    // Lo que pedia Escritura II pasa a pedir Pensar, Comunicar y Colaborar.
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['CCOM-1100'])
  })

  it('with Pensar, Comunicar y Colaborar keeps the Escritura seen before and the other one not needed', () => {
    const { byCode } = layer(['ESCR-1101', 'CCOM-1100'])
    expect(byCode.get('ESCR-1101')).toMatchObject({ credits: 2 })
    expect(byCode.get('ESCR-1101')?.transitionStatus).toBeUndefined()
    expect(byCode.get('ESCR-1102')).toMatchObject({ credits: 0, transitionStatus: 'not-needed' })
  })

  it('turns the needed pending CBUs into new 3-credit CBUs and marks the rest as not needed', () => {
    // Tabla 1, fila 2: CBCC + 1 CBU → faltan 3 CBU nuevos.
    const { byCode, courses } = layer([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX'])
    const planned = courses.filter(course => course.transitionStatus === 'planned-new')
    const notNeeded = courses.filter(course => course.transitionStatus === 'not-needed' && course.code.startsWith('CB'))
    expect(planned).toHaveLength(3)
    expect(planned.every(course => course.credits === 3)).toBe(true)
    expect(notNeeded.map(course => course.code)).toHaveLength(2)
    expect(notNeeded.every(course => course.credits === 0)).toBe(true)
    expect(byCode.get('CBCC-1177')).toMatchObject({ credits: 2, transitionStatus: 'approved-old' })
    // No se agregan CBU virtuales si alcanzan los del pensum.
    expect(byCode.has('CBU-NUEVO-1')).toBe(false)
    // 13 de CBU → CLE adicional de 1 crédito para llegar a 14.
    expect(byCode.get(TRANSITION_CLE_CODE)).toMatchObject({ credits: 1, generalEducationTag: 'cle', transitionStatus: 'added' })
  })

  it('with Escritura I leaves Escritura II and Pensar, Comunicar y Colaborar as options', () => {
    const { byCode } = layer(['ESCR-1101', 'CBCC-1177'])
    expect(byCode.get('ESCR-1102')).toMatchObject({ credits: 2 })
    expect(byCode.get('ESCR-1102')?.transitionStatus).toBeUndefined()
    expect(byCode.get('CCOM-1100')).toMatchObject({ credits: 3, transitionStatus: 'added' })
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['ESCR-1102'])
  })

  it('replaces pending Escritura with Pensar, Comunicar y Colaborar and remaps its prerequisites once it is approved', () => {
    const { byCode } = layer(['ESCR-1101', 'CCOM-1100', 'CBCC-1177'])
    expect(byCode.get('ESCR-1102')).toMatchObject({ transitionStatus: 'not-needed', credits: 0 })
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['CCOM-1100'])
  })

  it('keeps Escritura II when the student takes it in 2026-20', () => {
    const { byCode } = layer(['ESCR-1101', 'CBCC-1177'], { escritura2026: true })
    expect(byCode.get('ESCR-1102')?.transitionStatus).toBeUndefined()
    expect(byCode.get('CCOM-1100')).toMatchObject({ credits: 0, transitionStatus: 'not-needed' })
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['ESCR-1102'])
  })

  it('counts an approved virtual Pensar, Comunicar y Colaborar', () => {
    const { evaluation, byCode } = layer(['CCOM-1100', 'CBCC-1177'])
    expect(evaluation.approved.pcc).toBe(true)
    expect(evaluation.plan.communication).toBe('none')
    // Cumplida con Pensar, Comunicar y Colaborar: la Escritura pendiente ya no hace falta.
    expect(byCode.get('ESCR-1101')?.transitionStatus).toBe('not-needed')
  })

  it('plans the common Colombia course as the new 3-credit version when pending', () => {
    const { byCode } = layer([...ESCRITURA])
    expect(byCode.get('CBCC-1177')).toMatchObject({ credits: 3, transitionStatus: 'planned-new' })
  })

  it('counts an approved CBU marked as new with 3 credits', () => {
    const { byCode } = layer([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX'], { cbuKind: { 'CBCA-XXXX': 'nuevo' } })
    expect(byCode.get('CBCA-XXXX')).toMatchObject({ credits: 3, transitionStatus: 'approved-new' })
  })

  it('never plans a new Colombia-area CBU: a pending CBCO slot becomes free choice', () => {
    // Tiene Cultura; faltan 3 CBU nuevos y uno debe ser de Ciencia, Tecnología y Sociedad.
    const { byCode, courses } = layer([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX'])
    expect(byCode.get('CBCO-XXXX')).toMatchObject({ name: 'CBU nuevo de libre elección (3 cr)', transitionStatus: 'planned-new' })
    expect(byCode.get('CBPC-XXXX')).toMatchObject({ name: 'CBU nuevo: Ciencia, Tecnología y Sociedad (3 cr)', transitionStatus: 'planned-new' })
    const planned = courses.filter(course => course.transitionStatus === 'planned-new' && course.code !== 'CBCC-1177')
    expect(planned.some(course => course.name.includes('Colombia') || course.transitionNote?.includes('Colombia'))).toBe(false)
  })

  it('prefers the slot that opens the missing area over earlier pending slots', () => {
    // Tiene solo Cultura (CBCA + 3 libres de Cultura): falta 1 CBU nuevo y debe ser CBUT.
    const cultura = ['CBU1-XXXX', 'CBU2-XXXX', 'CBU3-XXXX'].reduce(
      (choices, code) => withCbuCourseType(choices, code, 'CBCA'),
      createEmptyTransitionChoices(),
    )
    const { evaluation, byCode } = layer([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX', 'CBU1-XXXX', 'CBU2-XXXX', 'CBU3-XXXX'], cultura)
    expect(evaluation.plan.newCbus).toBe(1)
    // El cupo de Pensamiento Científico pendiente es el que abre el área (no el de Colombia).
    expect(byCode.get('CBPC-XXXX')).toMatchObject({ name: 'CBU nuevo: Ciencia, Tecnología y Sociedad (3 cr)', transitionStatus: 'planned-new' })
    expect(byCode.get('CBCO-XXXX')?.transitionStatus).toBe('not-needed')
  })

  describe('pensum con solo cupos libres', () => {
    const FREE_PENSUM: Course[] = [
      ge('ESCR-1101', 2, 'espanol-escritura'), ge('ESCR-1102', 2, 'espanol-escritura'), ge('CBCC-1177', 2, 'cbu-colombia'),
      ge('CBU1-XXXX', 2, 'cbu-libre'), ge('CBU2-XXXX', 2, 'cbu-libre'), ge('CBU3-XXXX', 2, 'cbu-libre'), ge('CBU4-XXXX', 2, 'cbu-libre'),
    ]
    function freeLayer(firstCbu: 'CBCA' | 'CBCO') {
      const candidates = withTransitionCandidates(FREE_PENSUM)
      const choices = withCbuCourseType(createEmptyTransitionChoices(), 'CBU1-XXXX', firstCbu)
      const completed = new Set([...ESCRITURA, 'CBCC-1177', 'CBU1-XXXX'])
      const evaluation = evaluateReformTransition({ pensumCourses: candidates, completedCodes: completed, choices, approvedCredits: 0 })
      return new Map(applyReformTransitionLayer(candidates, evaluation, completed, choices).map(course => [course.code, course]))
    }

    it('names the only area a new CBU can open', () => {
      const byCode = freeLayer('CBCA')
      expect(byCode.get('CBU2-XXXX')).toMatchObject({ name: 'CBU nuevo: Ciencia, Tecnología y Sociedad (3 cr)' })
      expect(byCode.get('CBU2-XXXX')?.transitionNote).toContain('CBUT')
      expect(byCode.get('CBU3-XXXX')?.name).toBe('CBU nuevo de libre elección (3 cr)')
    })

    it('offers CBUH or CBUT when the student only has the Colombia area', () => {
      const byCode = freeLayer('CBCO')
      expect(byCode.get('CBU2-XXXX')?.name).toBe('CBU nuevo de libre elección (3 cr)')
      expect(byCode.get('CBU2-XXXX')?.transitionNote).toBe(
        'Debe ser de un área que aún no tienes: Culturas, Artes y Humanidades (CBUH) o Ciencia, Tecnología y Sociedad (CBUT).',
      )
    })
  })
})

describe('isCommunicationToggleBlocked', () => {
  it('allows at most one Escritura with Pensar, Comunicar y Colaborar', () => {
    expect(isCommunicationToggleBlocked('ESCR-1101', new Set(['CCOM-1100']))).toBe(false)
    expect(isCommunicationToggleBlocked('ESCR-1102', new Set(['CCOM-1100', 'ESCR-1101']))).toBe(true)
    expect(isCommunicationToggleBlocked('ESCR-1101', new Set(['CCOM-1100', 'ESCR-1102']))).toBe(true)
    // Con las dos Escrituras, Pensar, Comunicar y Colaborar no se puede marcar.
    expect(isCommunicationToggleBlocked('CCOM-1100', new Set(['ESCR-1101', 'ESCR-1102']))).toBe(true)
    expect(isCommunicationToggleBlocked('CCOM-1100', new Set(['ESCR-1101']))).toBe(false)
  })

  it('never blocks unmarking, nor courses outside communication', () => {
    expect(isCommunicationToggleBlocked('ESCR-1102', new Set(['ESCR-1101']))).toBe(false)
    expect(isCommunicationToggleBlocked('ESCR-1101', new Set(['CCOM-1100', 'ESCR-1101', 'ESCR-1102']))).toBe(false)
    expect(isCommunicationToggleBlocked('CCOM-1100', new Set(['CCOM-1100', 'ESCR-1101', 'ESCR-1102']))).toBe(false)
    expect(isCommunicationToggleBlocked('ISIS-1221', new Set(['CCOM-1100', 'ESCR-1101']))).toBe(false)
  })
})
