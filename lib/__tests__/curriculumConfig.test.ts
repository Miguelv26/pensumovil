import { describe, expect, it } from 'vitest'

import {
  countsTowardConfiguredLoadLimit,
  createCurriculumConfig,
  findSemesterCompletionBlockers,
  getCounterpartStorageKey,
  getCurriculumTotalCredits,
  resolveConfiguredCreditCap,
  resolveSemesterCreditLimits,
  semesterCreditWarningText,
} from '@/lib/curriculumConfig'
import type { Course, CourseStatus } from '@/lib/types'

describe('credit policy configuration', () => {
  it('returns default cap 20 for non-reformed curriculum without approval', () => {
    const config = createCurriculumConfig({
      viewId: 'antiguo',
      storageKey: 'ingenieria-isis-antiguo',
    })

    const cap = resolveConfiguredCreditCap({
      curriculumConfig: config,
      storageKey: config.storageKey,
      context: {
        semester: 1,
        enrollmentSemester: 1,
        isIntersemestral: false,
        totalCredits: 24,
        hasNonReformedHighLoadApproval: false,
      },
    })

    expect(config.reformStatus).toBe('non-reformed')
    expect(config.creditCapPolicy.kind).toBe('none')
    if (config.creditCapPolicy.kind === 'none') {
      expect(config.creditCapPolicy.defaultMaxCreditsPerSemester).toBe(20)
      expect(config.creditCapPolicy.maxCreditsPerSemesterWithApproval).toBe(25)
    }
    expect(cap).toBe(20)
  })

  it('returns cap 25 for non-reformed curriculum with approval enabled', () => {
    const config = createCurriculumConfig({
      viewId: 'antiguo',
      storageKey: 'ingenieria-isis-antiguo',
    })

    const cap = resolveConfiguredCreditCap({
      curriculumConfig: config,
      storageKey: config.storageKey,
      context: {
        semester: 1,
        enrollmentSemester: 1,
        isIntersemestral: false,
        totalCredits: 24,
        hasNonReformedHighLoadApproval: true,
      },
    })

    expect(cap).toBe(25)
  })

  it('returns 16 credits for reformed semester 1', () => {
    const config = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
    })

    const cap = resolveConfiguredCreditCap({
      curriculumConfig: config,
      storageKey: config.storageKey,
      context: {
        semester: 1,
        enrollmentSemester: 1,
        isIntersemestral: false,
        totalCredits: 0,
      },
    })

    expect(config.reformStatus).toBe('reformed')
    expect(cap).toBe(16)
  })

  it('returns 18 credits for reformed semester 2', () => {
    const config = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
    })

    const cap = resolveConfiguredCreditCap({
      curriculumConfig: config,
      storageKey: config.storageKey,
      context: {
        semester: 2,
        enrollmentSemester: 2,
        isIntersemestral: false,
        totalCredits: 0,
      },
    })

    expect(cap).toBe(18)
  })

  it('returns 18 credits for reformed semester 3+ without extra-credit approval', () => {
    const config = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
    })

    const cap = resolveConfiguredCreditCap({
      curriculumConfig: config,
      storageKey: config.storageKey,
      context: {
        semester: 3,
        enrollmentSemester: 3,
        isIntersemestral: false,
        totalCredits: 0,
        hasExtraCreditApproval: false,
      },
    })

    expect(cap).toBe(18)
  })

  it('returns 21 credits for reformed semester 3+ with extra-credit approval', () => {
    const config = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
    })

    const cap = resolveConfiguredCreditCap({
      curriculumConfig: config,
      storageKey: config.storageKey,
      context: {
        semester: 3,
        enrollmentSemester: 3,
        isIntersemestral: false,
        totalCredits: 0,
        hasExtraCreditApproval: true,
      },
    })

    expect(cap).toBe(21)
  })

  it('excludes non-counting courses from load-limit counting', () => {
    const config = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
    })

    const englishCourse: Course = {
      code: 'LENG-3999',
      name: 'Requisito de Idiomas',
      credits: 0,
      prereq: [],
      coreq: [],
      category: ['Idiomas'],
      semester: 8,
    }

    const sportsCourse: Course = {
      code: 'DEPO-1000',
      name: 'Curso de Deportes',
      credits: 2,
      prereq: [],
      coreq: [],
      category: ['Bienestar'],
      semester: 2,
    }

    const regularCourse: Course = {
      code: 'ISIS-1221',
      name: 'Introduccion a la Programacion',
      credits: 3,
      prereq: [],
      coreq: [],
      category: ['Programacion y Software'],
      semester: 1,
    }

    const explicitOverrideCourse: Course = {
      ...regularCourse,
      code: 'ISIS-9999',
      countsTowardLoadLimit: false,
    }

    expect(countsTowardConfiguredLoadLimit({ course: englishCourse, curriculumConfig: config })).toBe(false)
    expect(countsTowardConfiguredLoadLimit({ course: sportsCourse, curriculumConfig: config })).toBe(false)
    expect(countsTowardConfiguredLoadLimit({ course: regularCourse, curriculumConfig: config })).toBe(true)
    expect(countsTowardConfiguredLoadLimit({ course: explicitOverrideCourse, curriculumConfig: config })).toBe(false)
  })

  it('resolves counterpart storage key for ISIS without behavior changes', () => {
    const newConfig = createCurriculumConfig({
      viewId: '2025',
      storageKey: 'ingenieria-isis-2025',
      counterpartViewId: 'antiguo',
    })

    const oldConfig = createCurriculumConfig({
      viewId: 'antiguo',
      storageKey: 'ingenieria-isis-antiguo',
      counterpartViewId: '2025',
    })

    expect(getCounterpartStorageKey('ingenieria-isis-2025', newConfig)).toBe('ingenieria-isis-antiguo')
    expect(getCounterpartStorageKey('ingenieria-isis-antiguo', oldConfig)).toBe('ingenieria-isis-2025')
  })

  it('resolves counterpart storage key for non-ISIS view ids without hardcoded names', () => {
    const config = createCurriculumConfig({
      viewId: '2021',
      storageKey: 'ingenieria-iqui-2021',
      ruleset: 'iqui-2021',
      counterpartViewId: '2026-diferencial',
    })

    expect(getCounterpartStorageKey('ingenieria-iqui-2021', config)).toBe('ingenieria-iqui-2026-diferencial')
  })

  it('does not inherit ruleset help panel when catalog explicitly sets helpPanelId to null', () => {
    const config = createCurriculumConfig({
      viewId: 'nuevo',
      storageKey: 'ingenieria-isis-nuevo',
      ruleset: 'isis-2025',
      helpPanelId: null,
      faculty: 'ingenieria',
      career: 'isis',
    })

    expect(config.helpPanel).toBeNull()
  })

  it('uses ruleset credit-cap policy when resolving max credits for non-ISIS rulesets', () => {
    const config = createCurriculumConfig({
      viewId: '2021',
      storageKey: 'ingenieria-iqui-2021',
      ruleset: 'iqui-2021',
      helpPanelId: null,
      faculty: 'ingenieria',
      career: 'iqui',
    })

    expect(config.reformStatus).toBe('non-reformed')
    expect(config.maxCreditsPerSemester).toBe(20)
    expect(config.isOldCurriculum).toBe(true)
    expect(config.isNewCurriculum).toBe(false)
  })

  it('returns configured total credits (134) for isis-old even if raw dataset sum is 137', () => {
    const config = createCurriculumConfig({
      viewId: 'antiguo',
      storageKey: 'ingenieria-isis-antiguo',
      ruleset: 'isis-old',
      helpPanelId: 'isis-old',
      faculty: 'ingenieria',
      career: 'isis',
    })

    const sampleCourses: Course[] = [
      {
        code: 'BASE-001',
        name: 'Base grande',
        credits: 131,
        prereq: [],
        coreq: [],
      },
      {
        code: 'ISIS-3425',
        name: 'Sistemas Empresariales',
        credits: 3,
        prereq: [],
        coreq: [],
        optionalGroup: 'web-empresarial',
        isOptional: true,
      },
      {
        code: 'ISIS-3710',
        name: 'Programación con tecnologías web',
        credits: 3,
        prereq: [],
        coreq: [],
        optionalGroup: 'web-empresarial',
        isOptional: true,
      },
    ]

    const rawSum = sampleCourses.reduce((sum, c) => sum + c.credits, 0)
    expect(rawSum).toBe(137)

    const effectiveTotal = getCurriculumTotalCredits(sampleCourses, config)
    expect(effectiveTotal).toBe(134)
  })
})

describe('findSemesterCompletionBlockers', () => {
  const course = (code: string, overrides: Partial<Course> = {}): Course => ({
    code, name: code, credits: 3, prereq: [], coreq: [], category: [], semester: 2, ...overrides,
  })
  const statuses = (entries: Record<string, CourseStatus>) => new Map(Object.entries(entries))

  it('returns the locked courses that would be marked', () => {
    const blockers = findSemesterCompletionBlockers(
      [course('A'), course('B', { prereq: ['X'] })],
      new Set(),
      statuses({ A: 'unlocked', B: 'locked' }),
    )
    expect(blockers.map(c => c.code)).toEqual(['B'])
  })

  it('ignores completed, already homologated and non-included optional courses', () => {
    const blockers = findSemesterCompletionBlockers(
      [
        course('DONE', { prereq: ['X'] }),
        course('HOMO', { prereq: ['X'] }),
        course('OPT', { prereq: ['X'], optionalGroup: 'web-empresarial' }),
      ],
      new Set(['DONE']),
      statuses({ DONE: 'completed', HOMO: 'locked', OPT: 'locked' }),
      undefined,
      code => code === 'HOMO',
    )
    expect(blockers).toEqual([])
  })

  it('blocks a locked course even if the dataset marks it as homologable', () => {
    const blockers = findSemesterCompletionBlockers(
      [course('FLAG', { prereq: ['X'], isHomologable: true })],
      new Set(),
      statuses({ FLAG: 'locked' }),
    )
    expect(blockers.map(c => c.code)).toEqual(['FLAG'])
  })
})

describe('resolveSemesterCreditLimits', () => {
  const context = (enrollmentSemester: number) => ({ semester: enrollmentSemester, enrollmentSemester, isIntersemestral: false, totalCredits: 0 })

  it('uses the extracredit maximum as the hard limit from the third semester on (reformed)', () => {
    const curriculumConfig = createCurriculumConfig({ viewId: '2026', storageKey: 'ingenieria-isis-2026', ruleset: 'isis-2026-2' })

    expect(resolveSemesterCreditLimits({ curriculumConfig, storageKey: 'k', context: context(1) })).toEqual({ normal: 16, max: 16 })
    expect(resolveSemesterCreditLimits({ curriculumConfig, storageKey: 'k', context: context(2) })).toEqual({ normal: 18, max: 18 })
    expect(resolveSemesterCreditLimits({ curriculumConfig, storageKey: 'k', context: context(3) })).toEqual({ normal: 18, max: 21 })
  })

  it('uses the high-load maximum for non-reformed curricula', () => {
    const curriculumConfig = createCurriculumConfig({ viewId: 'antiguo', storageKey: 'ingenieria-isis-antiguo', ruleset: 'isis-old' })
    expect(resolveSemesterCreditLimits({ curriculumConfig, storageKey: 'k', context: context(4) })).toEqual({ normal: 20, max: 25 })
  })

  it('describes the warning for the student', () => {
    expect(semesterCreditWarningText({ load: 20, normal: 18, max: 21 })).toBe(
      '20 créditos: más de lo normal (18). Solo es válido si estás extracreditado (máx. 21).',
    )
  })
})
