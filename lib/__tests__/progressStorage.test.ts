import { beforeEach, describe, expect, it } from 'vitest'

import { createCurriculumConfig, getCounterpartStorageKey } from '@/lib/curriculumConfig'
import {
  getLegacyStorageKeys,
  migrateLegacyProgress,
  resolveProgressStorageKey,
  resolveSharedStorageKey,
} from '@/lib/progressStorage'
import { getCompletedCourses, getOptionalChoices, importPersistedState } from '@/lib/storage'

describe('resolveProgressStorageKey', () => {
  it('gives the Calculo and Precalculo versions of a pensum the same key', () => {
    expect(resolveProgressStorageKey('ingenieria', 'isis', '2026')).toBe('ingenieria-isis-2026')
    expect(resolveProgressStorageKey('ingenieria', 'isis', '2026-precalculo')).toBe('ingenieria-isis-2026')
    expect(resolveProgressStorageKey('ingenieria', 'isis', '2025-precalculo')).toBe('ingenieria-isis-2025')
    expect(resolveProgressStorageKey('ingenieria', 'isis', 'antiguo-precalculo')).toBe('ingenieria-isis-antiguo')
  })

  it('keeps its own key for views without versions', () => {
    expect(resolveProgressStorageKey('ingenieria', 'isis', 'homologaciones')).toBe('ingenieria-isis-homologaciones')
    expect(resolveProgressStorageKey('ingenieria', 'iqui', '2026-precalculo')).toBe('ingenieria-iqui-2026-precalculo')
  })
})

describe('resolveSharedStorageKey', () => {
  it('translates the old key of a Precalculo version (shared links)', () => {
    expect(resolveSharedStorageKey('ingenieria-isis-2026-precalculo')).toBe('ingenieria-isis-2026')
    expect(resolveSharedStorageKey('ingenieria-isis-2025')).toBe('ingenieria-isis-2025')
  })

  it('lists the old keys that now save into a shared key', () => {
    expect(getLegacyStorageKeys('ingenieria-isis-2026')).toEqual(['ingenieria-isis-2026-precalculo'])
  })
})

describe('getCounterpartStorageKey', () => {
  it('points the old Precalculo pensum to the shared key of the 2025-2 pensum', () => {
    const config = createCurriculumConfig({
      viewId: 'antiguo-precalculo',
      storageKey: 'ingenieria-isis-antiguo',
      ruleset: 'isis-old',
      counterpartViewId: '2025-precalculo',
      faculty: 'ingenieria',
      career: 'isis',
    })
    expect(getCounterpartStorageKey('ingenieria-isis-antiguo', config)).toBe('ingenieria-isis-2025')
  })
})

describe('migrateLegacyProgress', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('moves the progress of the Precalculo version to the shared key', () => {
    importPersistedState('ingenieria-isis-2026-precalculo', {
      completedCourses: ['MATE-1201', 'ISIS-1221'],
      optionalChoices: [],
      homologations: [],
    })
    localStorage.setItem('prereq-radar-layout-ingenieria-isis-2026-precalculo', '{"version":1,"byCourse":{}}')

    migrateLegacyProgress('ingenieria-isis-2026')

    expect(Array.from(getCompletedCourses('ingenieria-isis-2026')).sort()).toEqual(['ISIS-1221', 'MATE-1201'])
    expect(localStorage.getItem('prereq-radar-layout-ingenieria-isis-2026')).toBe('{"version":1,"byCourse":{}}')
    expect(Object.keys(localStorage).filter(key => key.endsWith('2026-precalculo'))).toEqual([])
  })

  it('joins completed courses when both versions have progress', () => {
    importPersistedState('ingenieria-isis-2026', {
      completedCourses: ['ISIS-1001'],
      optionalChoices: [{ courseCode: 'ISIS-3710', countAs: 'cle' }],
      homologations: [],
    })
    importPersistedState('ingenieria-isis-2026-precalculo', {
      completedCourses: ['MATE-1201'],
      optionalChoices: [{ courseCode: 'ISIS-3710', countAs: 'electiva-prof' }],
      homologations: [],
    })
    localStorage.setItem('prereq-radar-layout-ingenieria-isis-2026', 'calculo')
    localStorage.setItem('prereq-radar-layout-ingenieria-isis-2026-precalculo', 'precalculo')

    migrateLegacyProgress('ingenieria-isis-2026')

    expect(Array.from(getCompletedCourses('ingenieria-isis-2026')).sort()).toEqual(['ISIS-1001', 'MATE-1201'])
    expect(getOptionalChoices('ingenieria-isis-2026').get('ISIS-3710')?.countAs).toBe('cle')
    expect(localStorage.getItem('prereq-radar-layout-ingenieria-isis-2026')).toBe('calculo')
    expect(localStorage.getItem('prereq-radar-layout-ingenieria-isis-2026-precalculo')).toBeNull()
  })

  it('does nothing when there is nothing to migrate', () => {
    migrateLegacyProgress('ingenieria-isis-2026')
    expect(localStorage.length).toBe(0)
  })
})
