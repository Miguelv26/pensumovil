import { beforeEach, describe, expect, it } from 'vitest'

import {
  applySharedPlanPayload,
  buildShareHash,
  collectCurrentPlanPayload,
  decodeSharedPlan,
  encodeSharedPlan,
  parseSharedPlanFromHash,
  type SharedPlanPayload,
} from '@/lib/planShare'
import { getCompletedCourses, hasExistingProgress, saveCompletedCourses } from '@/lib/storage'

function buildPayload(overrides: Partial<SharedPlanPayload> = {}): SharedPlanPayload {
  return {
    v: 1,
    storageKey: 'ingenieria-isis-2025',
    completedCourses: ['ISIS-1001', 'ISIS-1221'],
    optionalChoices: [{ courseCode: 'CLE-1', countAs: 'cle' }],
    homologations: [{ newCourseCode: 'ISIS-2111', oldCourseCode: 'ISIS-1106' }],
    extraCreditApproval: true,
    layout: {
      version: 2,
      byCourse: { 'ISIS-1001': { semester: 1, index: 0 } },
      extraSemesters: [],
      hiddenSemesters: [],
      intersemestrals: [],
    },
    ...overrides,
  }
}

describe('encodeSharedPlan / decodeSharedPlan', () => {
  it('round-trips a payload through compression without losing data', () => {
    const payload = buildPayload()
    const decoded = decodeSharedPlan(encodeSharedPlan(payload))

    expect(decoded).toEqual(payload)
  })

  it('returns null for garbage input', () => {
    expect(decodeSharedPlan('not-a-valid-compressed-string!!')).toBeNull()
  })

  it('returns null for a well-formed but wrong-shaped payload (wrong version)', () => {
    const badVersion = encodeSharedPlan({ ...buildPayload(), v: 2 as unknown as 1 })
    expect(decodeSharedPlan(badVersion)).toBeNull()
  })

  it('returns null when storageKey is missing', () => {
    const payload = buildPayload()
    // @ts-expect-error probando entrada malformada a proposito
    delete payload.storageKey
    expect(decodeSharedPlan(encodeSharedPlan(payload))).toBeNull()
  })

  it('sanitizes malformed nested arrays instead of throwing', () => {
    const payload = buildPayload({
      completedCourses: ['ISIS-1001', 123 as unknown as string],
      optionalChoices: [{ courseCode: 'CLE-1', countAs: 'invalid' as never }],
    })
    const decoded = decodeSharedPlan(encodeSharedPlan(payload))

    expect(decoded?.completedCourses).toEqual(['ISIS-1001'])
    expect(decoded?.optionalChoices).toEqual([])
  })

  it('drops a malformed layout instead of keeping garbage', () => {
    const payload = buildPayload({ layout: { notAValidLayout: true } as never })
    const decoded = decodeSharedPlan(encodeSharedPlan(payload))

    expect(decoded?.layout).toBeUndefined()
  })

  it('returns null for an encoded string above the size cap, without attempting to decompress it', () => {
    expect(decodeSharedPlan('a'.repeat(50_001))).toBeNull()
  })

  it('drops a layout whose byCourse has more entries than the cap allows', () => {
    const byCourse: Record<string, { semester: number; index: number }> = {}
    for (let i = 0; i < 1001; i++) {
      byCourse[`COURSE-${i}`] = { semester: 1, index: i }
    }
    const payload = buildPayload({
      layout: { version: 2, byCourse, extraSemesters: [], hiddenSemesters: [], intersemestrals: [] },
    })
    const decoded = decodeSharedPlan(encodeSharedPlan(payload))

    expect(decoded?.layout).toBeUndefined()
    expect(decoded?.completedCourses).toEqual(payload.completedCourses)
  })
})

describe('buildShareHash / parseSharedPlanFromHash', () => {
  it('reports "absent" when there is no plan= in the hash', () => {
    expect(parseSharedPlanFromHash('')).toEqual({ status: 'absent' })
    expect(parseSharedPlanFromHash('#')).toEqual({ status: 'absent' })
    expect(parseSharedPlanFromHash('#foo=bar')).toEqual({ status: 'absent' })
  })

  it('reports "invalid" when plan= is present but corrupted', () => {
    expect(parseSharedPlanFromHash('#plan=garbage')).toEqual({ status: 'invalid' })
  })

  it('reports "ok" with the decoded payload for a valid hash built by buildShareHash', () => {
    const payload = buildPayload()
    const hash = `#${buildShareHash(payload)}`

    expect(parseSharedPlanFromHash(hash)).toEqual({ status: 'ok', payload })
  })
})

describe('collectCurrentPlanPayload / applySharedPlanPayload', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('collects the real current localStorage state for a storageKey', () => {
    const storageKey = 'ingenieria-isis-recolectar'
    saveCompletedCourses(new Set(['ISIS-1001']), storageKey)

    const payload = collectCurrentPlanPayload(storageKey)

    expect(payload.storageKey).toBe(storageKey)
    expect(payload.completedCourses).toContain('ISIS-1001')
  })

  it('applies a shared payload to localStorage for its storageKey', () => {
    const storageKey = 'ingenieria-isis-aplicar'
    const payload = buildPayload({ storageKey })

    expect(hasExistingProgress(storageKey)).toBe(false)

    applySharedPlanPayload(payload)

    expect(getCompletedCourses(storageKey).has('ISIS-1001')).toBe(true)
    expect(hasExistingProgress(storageKey)).toBe(true)
  })
})
