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
import { readCurriculumEdits, writeCurriculumEdits } from '@/lib/hooks/useCurriculumEdits'
import type { CurriculumEdits } from '@/lib/curriculumEdits'
import { getInfraTransitionChoices, saveInfraTransitionChoices } from '@/lib/isisInfraTransition'

const SAMPLE_EDITS: CurriculumEdits = {
  v: 1,
  base: { faculty: 'ingenieria', career: 'isis', view: '2025' },
  edited: { 'ISIS-1225': { credits: 4 } },
  added: [],
  removed: ['ISIS-1001'],
}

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

describe('curriculum edits in shared plans', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('round-trips edits through the encoded link', () => {
    const payload = buildPayload({ edits: SAMPLE_EDITS })
    expect(decodeSharedPlan(encodeSharedPlan(payload))?.edits).toEqual(SAMPLE_EDITS)
  })

  it('keeps old links without edits valid', () => {
    const decoded = decodeSharedPlan(encodeSharedPlan(buildPayload()))
    expect(decoded).not.toBeNull()
    expect(decoded?.edits).toBeUndefined()
  })

  it('drops corrupt edits but keeps the rest of the plan', () => {
    const corrupt = { ...buildPayload(), edits: { v: 1, base: { faculty: '../x', career: 'isis', view: '2025' } } }
    const decoded = decodeSharedPlan(encodeSharedPlan(corrupt as unknown as SharedPlanPayload))
    expect(decoded?.completedCourses).toEqual(['ISIS-1001', 'ISIS-1221'])
    expect(decoded?.edits).toBeUndefined()
  })

  it('collects stored edits and writes them back when applied', () => {
    const storageKey = 'ingenieria-isis-ediciones'
    writeCurriculumEdits(storageKey, SAMPLE_EDITS)
    const payload = collectCurrentPlanPayload(storageKey)
    expect(payload.edits).toEqual(SAMPLE_EDITS)

    localStorage.clear()
    applySharedPlanPayload(payload)
    expect(readCurriculumEdits(storageKey)).toEqual(SAMPLE_EDITS)
  })
})

describe('transition choices in shared plans', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('round-trips the 2026-20 transition choices and drops invalid ones', () => {
    const transition = { cbuKind: { 'CBCA-XXXX': 'nuevo' as const }, cbuArea: { 'CBU1-XXXX': 'colombia' as const }, escritura2026: true, had100Credits: false }
    expect(decodeSharedPlan(encodeSharedPlan(buildPayload({ transition })))?.transition).toEqual(transition)

    const corrupt = { ...buildPayload(), transition: { cbuKind: { 'CBCA-XXXX': 'raro' }, cbuArea: { 'CBU1-XXXX': 'marte' }, had100Credits: 'si' } }
    expect(decodeSharedPlan(encodeSharedPlan(corrupt as unknown as SharedPlanPayload))?.transition).toBeUndefined()
  })
})

describe('manual requirement checks in shared plans', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('round-trips the checked boxes and drops unknown ones', () => {
    const manualChecks = { 'prueba-espanol': true as const, 'tipo-e-1': true as const }
    expect(decodeSharedPlan(encodeSharedPlan(buildPayload({ manualChecks })))?.manualChecks).toEqual(manualChecks)

    const corrupt = { ...buildPayload(), manualChecks: { 'tipo-e-1': 'si', otro: true } }
    expect(decodeSharedPlan(encodeSharedPlan(corrupt as unknown as SharedPlanPayload))?.manualChecks).toBeUndefined()
  })
})

describe('DISC transition choices in shared plans', () => {
  const KEY = 'ingenieria-isis-antiguo'
  const CHOICES = { answered: true, scenario: 1 as const, seen1404or3302: false, box3302Course: 'ISIS-3710' }

  beforeEach(() => {
    localStorage.clear()
  })

  it('collects the scenario and the ISIS-3302 box choice, and writes them back when applied', () => {
    saveInfraTransitionChoices(CHOICES, KEY)
    const payload = collectCurrentPlanPayload(KEY)
    expect(payload.infraTransition).toEqual(CHOICES)

    localStorage.clear()
    applySharedPlanPayload(decodeSharedPlan(encodeSharedPlan(payload))!)
    expect(getInfraTransitionChoices(KEY)).toEqual(CHOICES)
  })

  it('does not add them to plans that never chose anything', () => {
    expect(collectCurrentPlanPayload(KEY).infraTransition).toBeUndefined()
  })

  it('drops invalid values from a hand-made link', () => {
    const decoded = decodeSharedPlan(encodeSharedPlan(buildPayload({
      storageKey: KEY,
      infraTransition: { answered: true, scenario: 7, box3302Course: 'ISIS-9999', seen1404or3302: 'si' } as never,
    })))
    expect(decoded?.infraTransition).toEqual({ answered: true, scenario: undefined, seen1404or3302: false, box3302Course: undefined })
  })

  it('clears the own choices when the shared plan brings none (the questionnaire shows again)', () => {
    saveInfraTransitionChoices(CHOICES, KEY)
    applySharedPlanPayload(buildPayload({ storageKey: KEY }))
    expect(getInfraTransitionChoices(KEY)).toEqual({ answered: false })
  })
})

