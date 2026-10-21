import { describe, expect, it } from 'vitest'

import {
  applyReformTransitionLayer,
  createEmptyTransitionChoices,
  TRANSITION_CLE_CODE,
  withTransitionCandidates,
  describeTransitionSteps,
  evaluateReformTransition,
  findColombiaCommonCode,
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

describe('casos de comunicación', () => {
  it('case #4: Escritura I approved, II pending', () => {
    const result = evaluate(['ESCR-1101', 'CBCC-1177'])
    expect(result.caseNumber).toBe(4)
    expect(result.cbuCase).toBe(1)
    expect(result.plan.communication).toBe('escritura-2-or-pcc')
    // Se planea Pensar, Comunicar y Colaborar: 2 (Escritura I) + 3 = 5.
    expect(result.plan.projectedCommunicationCredits).toBe(5)
  })

  it('case #4 with Escritura II in 2026-20 plans 2 credits', () => {
    const result = evaluate(['ESCR-1101', 'CBCC-1177'], { escritura2026: true })
    expect(result.plan.communication).toBe('escritura-2')
    expect(result.plan.projectedCommunicationCredits).toBe(4)
  })

  it('case #5: no Escritura approved, plans Pensar, Comunicar y Colaborar', () => {
    const result = evaluate(['CBCC-1177'])
    expect(result.caseNumber).toBe(5)
    expect(result.plan.communication).toBe('pcc')
    // 3 (PCC) + 14 (CBCC + 4 nuevos) = 17 → 1 crédito de CLE extra.
    expect(result.plan.extraCleCredits).toBe(1)
  })
})

describe('reglas generales', () => {
  it('is complete with Escritura and the 7 old CBUs (4 + 14 = 18 credits)', () => {
    const result = evaluate([...ESCRITURA, 'CBCC-1177', 'CBCO-XXXX', 'CBCA-XXXX', 'CBPC-XXXX', 'CBU1-XXXX', 'CBU2-XXXX', 'CBU3-XXXX'])
    expect(result.complete).toBe(true)
    expect(result.caseNumber).toBeNull()
    expect(describeTransitionSteps(result)).toEqual([])
  })

  it('still needs extra CLE when the CBU rules are met but communication + CBU is under 18', () => {
    // 6 CBU antiguos (12 créditos) + Escritura (4) = 16.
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
  })

  it('decides tipo E / Épsilon from the answer, or from approved credits until answered', () => {
    expect(evaluate([], {}, 120).epsilon).toEqual({ applies: true, answered: false })
    expect(evaluate([], { had100Credits: false }, 120).epsilon).toEqual({ applies: false, answered: true })
    expect(evaluate([], {}, 40).epsilon.applies).toBe(false)
  })

  it('describes the pending steps', () => {
    const steps = describeTransitionSteps(evaluate(['ESCR-1101', 'CBCC-1177', 'CBCA-XXXX']))
    expect(steps[0]).toContain('Escritura Universitaria II')
    expect(steps.some(step => step.includes('3 CBU nuevos') && step.includes('área que aún no tienes'))).toBe(true)
    // Escritura I (2) + Pensar, Comunicar y Colaborar (3) + 13 de CBU = 18: no hace falta CLE extra.
    expect(steps.some(step => step.includes('CLE adicional'))).toBe(false)

    const withCle = describeTransitionSteps(evaluate([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX']))
    expect(withCle.some(step => step.includes('1 crédito de CLE adicional'))).toBe(true)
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

  it('turns the needed pending CBUs into new 3-credit CBUs and marks the rest as not needed', () => {
    // Tabla 1, fila 2: CBCC + 1 CBU → faltan 3 CBU nuevos.
    const { byCode, courses } = layer([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX'])
    const planned = courses.filter(course => course.transitionStatus === 'planned-new')
    const notNeeded = courses.filter(course => course.transitionStatus === 'not-needed')
    expect(planned).toHaveLength(3)
    expect(planned.every(course => course.credits === 3)).toBe(true)
    expect(notNeeded.map(course => course.code)).toHaveLength(2)
    expect(notNeeded.every(course => course.credits === 0)).toBe(true)
    expect(byCode.get('CBCC-1177')).toMatchObject({ credits: 2, transitionStatus: 'approved-old' })
    // No se agregan CBU virtuales si alcanzan los del pensum.
    expect(byCode.has('CBU-NUEVO-1')).toBe(false)
    // 4 (Escritura) + 13 = 17 → CLE adicional de 1 crédito.
    expect(byCode.get(TRANSITION_CLE_CODE)).toMatchObject({ credits: 1, generalEducationTag: 'cle', transitionStatus: 'added' })
  })

  it('replaces pending Escritura with Pensar, Comunicar y Colaborar and remaps its prerequisites', () => {
    const { byCode } = layer(['ESCR-1101', 'CBCC-1177'])
    expect(byCode.get('ESCR-1102')).toMatchObject({ transitionStatus: 'not-needed', credits: 0 })
    expect(byCode.get('CCOM-1100')).toMatchObject({ credits: 3, transitionStatus: 'added' })
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['CCOM-1100'])
  })

  it('keeps Escritura II when the student takes it in 2026-20', () => {
    const { byCode } = layer(['ESCR-1101', 'CBCC-1177'], { escritura2026: true })
    expect(byCode.get('ESCR-1102')?.transitionStatus).toBeUndefined()
    expect(byCode.has('CCOM-1100')).toBe(false)
    expect(byCode.get('ISIS-1511')?.prereq).toEqual(['ESCR-1102'])
  })

  it('counts an approved virtual Pensar, Comunicar y Colaborar', () => {
    const { evaluation, byCode } = layer(['CCOM-1100', 'CBCC-1177'])
    expect(evaluation.approved.pcc).toBe(true)
    expect(evaluation.plan.communication).toBe('none')
    expect(byCode.get('ESCR-1101')?.transitionStatus).toBeUndefined()
  })

  it('plans the common Colombia course as the new 3-credit version when pending', () => {
    const { byCode } = layer([...ESCRITURA])
    expect(byCode.get('CBCC-1177')).toMatchObject({ credits: 3, transitionStatus: 'planned-new' })
  })

  it('counts an approved CBU marked as new with 3 credits', () => {
    const { byCode } = layer([...ESCRITURA, 'CBCC-1177', 'CBCA-XXXX'], { cbuKind: { 'CBCA-XXXX': 'nuevo' } })
    expect(byCode.get('CBCA-XXXX')).toMatchObject({ credits: 3, transitionStatus: 'approved-new' })
  })
})
