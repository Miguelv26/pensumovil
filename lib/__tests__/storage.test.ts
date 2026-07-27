import { beforeEach, describe, expect, it } from 'vitest'

import {
  getCompletedCourses,
  getExtraCreditApproval,
  getHomologations,
  getNonReformedHighLoadApproval,
  getOptionalChoices,
  hasExistingProgress,
  importPersistedState,
  saveCompletedCourses,
  saveExtraCreditApproval,
  saveNonReformedHighLoadApproval,
} from '@/lib/storage'

describe('storage compatibility', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('keeps legacy completed-courses compatibility and migrates to versioned state', () => {
    const storageKey = 'ingenieria-isis-nuevo'
    localStorage.setItem(
      `prereq-radar-completed-courses-${storageKey}`,
      JSON.stringify(['ISIS-1221', 'ISIS-1001'])
    )

    const completed = getCompletedCourses(storageKey)
    const versionedRaw = localStorage.getItem(`prereq-radar-state-${storageKey}`)

    expect(completed.has('ISIS-1221')).toBe(true)
    expect(completed.has('ISIS-1001')).toBe(true)
    expect(versionedRaw).toBeTruthy()
  })

  it('defaults extra-credit approval to false when no persisted value exists', () => {
    const storageKey = 'ingenieria-isis-nuevo'

    expect(getExtraCreditApproval(storageKey)).toBe(false)
  })

  it('persists extra-credit approval without breaking other persisted data', () => {
    const storageKey = 'ingenieria-isis-nuevo'

    saveCompletedCourses(new Set(['ISIS-1221']), storageKey)
    saveExtraCreditApproval(true, storageKey)

    const completed = getCompletedCourses(storageKey)
    const approval = getExtraCreditApproval(storageKey)

    expect(completed.has('ISIS-1221')).toBe(true)
    expect(approval).toBe(true)
  })

  it('defaults non-reformed high-load approval to false when missing', () => {
    const storageKey = 'ingenieria-isis-antiguo'

    expect(getNonReformedHighLoadApproval(storageKey)).toBe(false)
  })

  it('persists non-reformed high-load approval without breaking other persisted data', () => {
    const storageKey = 'ingenieria-isis-antiguo'

    saveCompletedCourses(new Set(['ISIS-1221']), storageKey)
    saveNonReformedHighLoadApproval(true, storageKey)

    const completed = getCompletedCourses(storageKey)
    const approval = getNonReformedHighLoadApproval(storageKey)

    expect(completed.has('ISIS-1221')).toBe(true)
    expect(approval).toBe(true)
  })

  it('hasExistingProgress is false for a storageKey with nothing persisted yet', () => {
    expect(hasExistingProgress('ingenieria-isis-nunca-usado')).toBe(false)
  })

  it('hasExistingProgress is true once any state has been saved', () => {
    const storageKey = 'ingenieria-isis-nuevo'
    saveCompletedCourses(new Set(['ISIS-1221']), storageKey)

    expect(hasExistingProgress(storageKey)).toBe(true)
  })

  it('hasExistingProgress stays false after a plain read-only getter call (regression: readState auto-migrates an empty versioned key on first read, which must not count as "existing progress")', () => {
    const storageKey = 'ingenieria-isis-nunca-tocado'

    // Simula lo que ya hace el efecto de montaje de CourseMap: llamar getters de solo lectura
    // antes de que cualquier codigo pregunte si hay progreso existente.
    getCompletedCourses(storageKey)
    getOptionalChoices(storageKey)
    getExtraCreditApproval(storageKey)

    expect(hasExistingProgress(storageKey)).toBe(false)
  })

  it('importPersistedState writes completedCourses, optionalChoices and homologations in one shot', () => {
    const storageKey = 'ingenieria-isis-importado'

    importPersistedState(storageKey, {
      completedCourses: ['ISIS-1001'],
      optionalChoices: [{ courseCode: 'CLE-1', countAs: 'cle' }],
      homologations: [{ newCourseCode: 'ISIS-2111', oldCourseCode: 'ISIS-1106' }],
      extraCreditApproval: true,
    })

    expect(getCompletedCourses(storageKey).has('ISIS-1001')).toBe(true)
    expect(getOptionalChoices(storageKey).get('CLE-1')?.countAs).toBe('cle')
    expect(getHomologations(storageKey).get('ISIS-2111')).toBe('ISIS-1106')
    expect(getExtraCreditApproval(storageKey)).toBe(true)
  })

  it('importPersistedState sanitizes malformed entries instead of throwing', () => {
    const storageKey = 'ingenieria-isis-importado-sucio'

    importPersistedState(storageKey, {
      completedCourses: ['ISIS-1001', 123 as unknown as string, null as unknown as string],
      optionalChoices: [{ courseCode: 'CLE-1', countAs: 'not-a-valid-value' as never }],
      homologations: [{ newCourseCode: 'ISIS-2111' } as unknown as { newCourseCode: string; oldCourseCode: string }],
    })

    expect(Array.from(getCompletedCourses(storageKey))).toEqual(['ISIS-1001'])
    expect(getOptionalChoices(storageKey).size).toBe(0)
    expect(getHomologations(storageKey).size).toBe(0)
  })
})
