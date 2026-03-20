import { beforeEach, describe, expect, it } from 'vitest'

import {
  getCompletedCourses,
  getExtraCreditApproval,
  getNonReformedHighLoadApproval,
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
})
