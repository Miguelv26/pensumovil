import { describe, expect, it } from 'vitest'

import {
  countsTowardConfiguredLoadLimit,
  createCurriculumConfig,
  getCounterpartStorageKey,
  resolveConfiguredCreditCap,
} from '@/lib/curriculumConfig'
import type { Course } from '@/lib/types'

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
      viewId: '2024',
      storageKey: 'ingenieria-test-carrera-2024',
      ruleset: 'test-2024',
      counterpartViewId: '2026',
    })

    expect(getCounterpartStorageKey('ingenieria-test-carrera-2024', config)).toBe('ingenieria-test-carrera-2026')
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
})
