import { describe, expect, it } from 'vitest'

import {
  applyCurriculumEdits,
  countEdits,
  createEmptyEdits,
  diffCourses,
  findEditIssues,
  resolveOriginalCode,
  sanitizeCurriculumEdits,
  summarizeEdits,
  withAddedCourse,
  withCourseUpdate,
  withRemovedCourse,
  withRevertedCourse,
  type CurriculumEdits,
} from '@/lib/curriculumEdits'
import { findCourseReferenceIssues } from '@/lib/datasetValidation'
import type { Course } from '@/lib/types'

const BASE = { faculty: 'ingenieria', career: 'isis', view: '2026' }

function course(code: string, overrides: Partial<Course> = {}): Course {
  return { code, name: `Curso ${code}`, credits: 3, prereq: [], coreq: [], semester: 1, category: ['Área'], ...overrides }
}

const OFFICIAL: Course[] = [
  course('ISIS-1221'),
  course('ISIS-1225', { prereq: ['ISIS-1221'], semester: 2 }),
  course('ISIS-2603', { prereq: ['ISIS-1225'], coreq: ['ISIS-1221'], semester: 3 }),
]

function edits(overrides: Partial<CurriculumEdits> = {}): CurriculumEdits {
  return { ...createEmptyEdits(BASE), ...overrides }
}

describe('applyCurriculumEdits', () => {
  it('returns the same array reference when there are no edits', () => {
    expect(applyCurriculumEdits(OFFICIAL, null).courses).toBe(OFFICIAL)
    expect(applyCurriculumEdits(OFFICIAL, edits()).courses).toBe(OFFICIAL)
  })

  it('applies field patches, additions and removals', () => {
    const { courses, skipped } = applyCurriculumEdits(OFFICIAL, edits({
      edited: { 'ISIS-1225': { credits: 4 } },
      added: [course('ISIS-9999', { semester: 4 })],
      removed: ['ISIS-2603'],
    }))

    expect(skipped).toEqual([])
    expect(courses.map(c => c.code)).toEqual(['ISIS-1221', 'ISIS-1225', 'ISIS-9999'])
    expect(courses.find(c => c.code === 'ISIS-1225')?.credits).toBe(4)
  })

  it('removes a deleted course from the prereqs and coreqs of the others', () => {
    const { courses } = applyCurriculumEdits(OFFICIAL, edits({ removed: ['ISIS-1221'] }))

    expect(courses.find(c => c.code === 'ISIS-1225')?.prereq).toEqual([])
    expect(courses.find(c => c.code === 'ISIS-2603')?.coreq).toEqual([])
  })

  it('is idempotent and reports edits whose course no longer exists', () => {
    const patch = edits({
      edited: { 'GONE-1000': { credits: 1 } },
      removed: ['GONE-2000'],
      added: [course('ISIS-1221')],
    })
    const once = applyCurriculumEdits(OFFICIAL, patch)
    const twice = applyCurriculumEdits(once.courses, patch)

    expect(once.skipped.sort()).toEqual(['GONE-1000', 'GONE-2000', 'ISIS-1221'])
    expect(twice.courses).toEqual(once.courses)
  })
})

describe('edit helpers', () => {
  it('withCourseUpdate drops fields that go back to the official value', () => {
    let next = withCourseUpdate(edits(), OFFICIAL, 'ISIS-1225', { credits: 4, prereq: ['ISIS-1221'] })
    expect(next.edited).toEqual({ 'ISIS-1225': { credits: 4 } })

    next = withCourseUpdate(next, OFFICIAL, 'ISIS-1225', { credits: 3 })
    expect(next.edited).toEqual({})
  })

  it('withCourseUpdate edits an added course in place', () => {
    const withNew = withAddedCourse(edits(), course('ISIS-9999'))
    const next = withCourseUpdate(withNew, OFFICIAL, 'ISIS-9999', { name: 'Nuevo nombre' })

    expect(next.added).toHaveLength(1)
    expect(next.added[0].name).toBe('Nuevo nombre')
  })

  it('withRemovedCourse deletes an added course and the references to it', () => {
    let next = withAddedCourse(edits(), course('ISIS-9999'))
    next = withCourseUpdate(next, OFFICIAL, 'ISIS-2603', { prereq: ['ISIS-1225', 'ISIS-9999'] })
    next = withRemovedCourse(next, OFFICIAL, 'ISIS-9999')

    expect(next.added).toEqual([])
    expect(next.edited).toEqual({})
    expect(next.removed).toEqual([])
  })

  it('withRemovedCourse / withRevertedCourse round-trip an official course', () => {
    let next = withCourseUpdate(edits(), OFFICIAL, 'ISIS-1225', { credits: 4 })
    next = withRemovedCourse(next, OFFICIAL, 'ISIS-1225')
    expect(next.removed).toEqual(['ISIS-1225'])
    expect(next.edited).toEqual({})

    next = withRevertedCourse(next, OFFICIAL, 'ISIS-1225')
    expect(countEdits(next)).toBe(0)
  })
})

describe('diffCourses', () => {
  it('produces a patch that reproduces the edited list', () => {
    const patch = edits({
      edited: { 'ISIS-2603': { prereq: ['ISIS-1221'], semester: 4 } },
      added: [course('ISIS-9999')],
      removed: ['ISIS-1225'],
    })
    const edited = applyCurriculumEdits(OFFICIAL, patch).courses
    const diff = diffCourses(OFFICIAL, edited, BASE)

    expect(applyCurriculumEdits(OFFICIAL, diff).courses).toEqual(edited)
    expect(diff.removed).toEqual(['ISIS-1225'])
    expect(diff.added.map(c => c.code)).toEqual(['ISIS-9999'])
  })

  it('ignores prereq order changes', () => {
    const reordered = OFFICIAL.map(c => (c.code === 'ISIS-2603' ? { ...c, prereq: [...c.prereq].reverse() } : c))
    expect(countEdits(diffCourses(OFFICIAL, reordered, BASE))).toBe(0)
  })
})

describe('findEditIssues', () => {
  it('detects a prerequisite cycle introduced by an edit', () => {
    const edited = applyCurriculumEdits(OFFICIAL, edits({ edited: { 'ISIS-1221': { prereq: ['ISIS-2603'] } } })).courses
    const issues = findEditIssues(edited, OFFICIAL)

    expect(issues.some(issue => issue.message.includes('ciclo'))).toBe(true)
  })

  it('detects missing references, duplicates and invalid fields', () => {
    const edited = applyCurriculumEdits(OFFICIAL, edits({
      edited: { 'ISIS-1225': { prereq: ['NOPE-1000'], credits: 99 } },
      added: [course('ISIS-9999', { semester: 0 })],
    })).courses
    const messages = findEditIssues(edited, OFFICIAL).map(issue => issue.message).join('\n')

    expect(messages).toContain('NOPE-1000')
    expect(messages).toContain('créditos')
    expect(messages).toContain('semestre')
  })

  it('does not block on problems that the official dataset already had', () => {
    const brokenOfficial = [...OFFICIAL, course('ISIS-3000', { prereq: ['MISSING-1'] })]
    const edited = applyCurriculumEdits(brokenOfficial, edits({ edited: { 'ISIS-1221': { credits: 4 } } })).courses

    expect(findEditIssues(edited, brokenOfficial)).toEqual([])
  })
})

describe('findCourseReferenceIssues', () => {
  it('reports no issues for a consistent dataset', () => {
    expect(findCourseReferenceIssues(OFFICIAL)).toEqual([])
  })

  it('reports a self prerequisite as a cycle', () => {
    const issues = findCourseReferenceIssues([course('A-1', { prereq: ['A-1'] })])
    expect(issues.map(issue => issue.kind)).toEqual(['prereq-cycle'])
  })
})

describe('summarizeEdits', () => {
  it('describes every change in one readable line', () => {
    const lines = summarizeEdits(edits({
      edited: { 'ISIS-1225': { credits: 4 } },
      added: [course('ISIS-9999', { semester: 5 })],
      removed: ['ISIS-2603'],
    }), OFFICIAL)

    expect(lines).toEqual([
      'ISIS-1225: créditos 3 → 4',
      'Nuevo curso ISIS-9999 — Curso ISIS-9999 (3 créditos, semestre 5)',
      'Eliminado ISIS-2603 — Curso ISIS-2603',
    ])
  })
})

describe('sanitizeCurriculumEdits', () => {
  it('round-trips valid edits', () => {
    const valid = edits({
      edited: { 'ISIS-1225': { credits: 4, prereq: ['ISIS-1221'] } },
      added: [course('ISIS-9999')],
      removed: ['ISIS-2603'],
    })
    expect(sanitizeCurriculumEdits(JSON.parse(JSON.stringify(valid)))).toEqual(valid)
  })

  it('rejects the wrong version or an unsafe base', () => {
    expect(sanitizeCurriculumEdits({ ...edits(), v: 2 })).toBeNull()
    expect(sanitizeCurriculumEdits({ ...edits(), base: { ...BASE, career: '../../etc' } })).toBeNull()
    expect(sanitizeCurriculumEdits('nope')).toBeNull()
  })

  it('drops malformed entries instead of failing everything', () => {
    const sanitized = sanitizeCurriculumEdits({
      ...edits(),
      edited: {
        'ISIS-1225': { credits: 'four', name: 'Ok', semester: 3.5, prereq: ['ok-lower', 'ISIS-1221', 42] },
        '<script>': { credits: 1 },
      },
      added: [{ code: 'bad code', name: 'x', credits: 1 }, { code: 'ISIS-9999', name: '', credits: 1 }],
      removed: ['ISIS-2603', 7, 'ISIS-2603'],
    })

    expect(sanitized?.edited).toEqual({ 'ISIS-1225': { name: 'Ok', prereq: ['ISIS-1221'] } })
    expect(sanitized?.added).toEqual([])
    expect(sanitized?.removed).toEqual(['ISIS-2603'])
  })

  it('caps huge inputs', () => {
    const removed = Array.from({ length: 5000 }, (_, i) => `ABCD-${i}`)
    expect(sanitizeCurriculumEdits({ ...edits(), removed })?.removed.length).toBe(300)
  })
})

describe('renaming a course code', () => {
  it('renames an official course and updates the references of the others', () => {
    const next = withCourseUpdate(edits(), OFFICIAL, 'ISIS-1221', { code: 'ISIS-1220' })
    const { courses } = applyCurriculumEdits(OFFICIAL, next)

    expect(next.edited).toEqual({ 'ISIS-1221': { code: 'ISIS-1220' } })
    expect(courses.map(c => c.code)).toEqual(['ISIS-1220', 'ISIS-1225', 'ISIS-2603'])
    expect(courses.find(c => c.code === 'ISIS-1225')?.prereq).toEqual(['ISIS-1220'])
    expect(courses.find(c => c.code === 'ISIS-2603')?.coreq).toEqual(['ISIS-1220'])
    expect(findEditIssues(courses, OFFICIAL)).toEqual([])
  })

  it('keeps editing, removing and reverting a renamed course by its current code', () => {
    let next = withCourseUpdate(edits(), OFFICIAL, 'ISIS-1225', { code: 'ISIS-1230' })
    expect(resolveOriginalCode(next, 'ISIS-1230')).toBe('ISIS-1225')

    next = withCourseUpdate(next, OFFICIAL, 'ISIS-1230', { credits: 4 })
    expect(next.edited).toEqual({ 'ISIS-1225': { code: 'ISIS-1230', credits: 4 } })

    // Renombrar de vuelta al codigo oficial deja solo el cambio de creditos.
    next = withCourseUpdate(next, OFFICIAL, 'ISIS-1230', { code: 'ISIS-1225' })
    expect(next.edited).toEqual({ 'ISIS-1225': { credits: 4 } })

    next = withCourseUpdate(next, OFFICIAL, 'ISIS-1225', { code: 'ISIS-1230' })
    const removed = withRemovedCourse(next, OFFICIAL, 'ISIS-1230')
    expect(removed.removed).toEqual(['ISIS-1225'])
    expect(removed.edited).toEqual({})

    expect(countEdits(withRevertedCourse(next, OFFICIAL, 'ISIS-1230'))).toBe(0)
  })

  it('updates references the student added when renaming or reverting', () => {
    let next = withCourseUpdate(edits(), OFFICIAL, 'ISIS-1221', { code: 'ISIS-1220' })
    next = withAddedCourse(next, course('ISIS-9999', { prereq: ['ISIS-1220'] }))
    next = withCourseUpdate(next, OFFICIAL, 'ISIS-1220', { code: 'ISIS-1219' })
    expect(next.added[0].prereq).toEqual(['ISIS-1219'])

    next = withRevertedCourse(next, OFFICIAL, 'ISIS-1219')
    expect(next.added[0].prereq).toEqual(['ISIS-1221'])
    expect(next.edited).toEqual({})
  })

  it('renames an added course and the references to it', () => {
    let next = withAddedCourse(edits(), course('ISIS-9999'))
    next = withCourseUpdate(next, OFFICIAL, 'ISIS-2603', { prereq: ['ISIS-1225', 'ISIS-9999'] })
    next = withCourseUpdate(next, OFFICIAL, 'ISIS-9999', { code: 'ISIS-9998' })

    expect(next.added.map(c => c.code)).toEqual(['ISIS-9998'])
    expect(next.edited['ISIS-2603'].prereq).toEqual(['ISIS-1225', 'ISIS-9998'])
  })

  it('blocks renaming to a code that already exists or is malformed', () => {
    const duplicate = applyCurriculumEdits(OFFICIAL, withCourseUpdate(edits(), OFFICIAL, 'ISIS-1221', { code: 'ISIS-1225' })).courses
    expect(findEditIssues(duplicate, OFFICIAL).map(issue => issue.message).join('\n')).toContain('Ya existe un curso con el código ISIS-1225')

    const malformed = applyCurriculumEdits(OFFICIAL, withCourseUpdate(edits(), OFFICIAL, 'ISIS-1221', { code: 'isis 1' })).courses
    expect(findEditIssues(malformed, OFFICIAL).map(issue => issue.message).join('\n')).toContain('el código debe tener')
  })

  it('summarizes and sanitizes code changes', () => {
    const renamed = withCourseUpdate(edits(), OFFICIAL, 'ISIS-1221', { code: 'ISIS-1220' })
    expect(summarizeEdits(renamed, OFFICIAL)).toEqual(['ISIS-1221: código ISIS-1221 → ISIS-1220'])

    const sanitized = sanitizeCurriculumEdits({ ...edits(), edited: { 'ISIS-1221': { code: '../x', credits: 4 } } })
    expect(sanitized?.edited).toEqual({ 'ISIS-1221': { credits: 4 } })
  })
})
