import { describe, expect, it } from 'vitest'

import {
  buildInverseHomologationMap,
  collectHomologableCourses,
  findCourseCodeLinkedByOldCode,
  mergeHomologationMappings,
} from '@/lib/services/homologationService'
import type { Homologations } from '@/lib/homologations'
import type { Course } from '@/lib/types'

function buildCourse(code: string, metadata?: Partial<Course>): Course {
  return {
    code,
    name: code,
    credits: 3,
    prereq: [],
    coreq: [],
    category: [],
    ...metadata,
  }
}

describe('mergeHomologationMappings', () => {
  it('prefers the primary mapping and fills gaps from the secondary one', () => {
    const primary = new Map([['A', 'from-primary']])
    const secondary = new Map([
      ['A', 'from-secondary'],
      ['B', 'from-secondary'],
    ])

    const merged = mergeHomologationMappings(primary, secondary)

    expect(merged.get('A')).toBe('from-primary')
    expect(merged.get('B')).toBe('from-secondary')
  })
})

describe('buildInverseHomologationMap', () => {
  it('returns an empty map when it is not the old curriculum', () => {
    const homologations = new Map([['NEW-1', 'OLD-1']])
    expect(buildInverseHomologationMap(homologations, false).size).toBe(0)
  })

  it('inverts new->old into old->new when it is the old curriculum', () => {
    const homologations = new Map([
      ['NEW-1', 'OLD-1'],
      ['NEW-2', 'OLD-2'],
    ])

    const inverse = buildInverseHomologationMap(homologations, true)

    expect(inverse.get('OLD-1')).toBe('NEW-1')
    expect(inverse.get('OLD-2')).toBe('NEW-2')
  })
})

describe('collectHomologableCourses', () => {
  const homologationsData: Homologations = {
    newToOld: { 'NEW-1': ['OLD-1'], 'NEW-2': ['OLD-2'] },
    oldToNew: { 'OLD-1': ['NEW-1'], 'OLD-2': ['NEW-2'] },
  }
  const referenceNewCurriculumCourses: Course[] = [buildCourse('NEW-1'), buildCourse('NEW-2')]

  it('returns an empty list when it is not the old curriculum', () => {
    const result = collectHomologableCourses({
      isOldCurriculum: false,
      homologationsData,
      referenceNewCurriculumCourses,
      completedCourses: new Set(),
    })

    expect(result).toEqual([])
  })

  it('returns new-curriculum courses with a homologation that are not yet completed', () => {
    const result = collectHomologableCourses({
      isOldCurriculum: true,
      homologationsData,
      referenceNewCurriculumCourses,
      completedCourses: new Set(['NEW-1']),
    })

    expect(result.map(c => c.code)).toEqual(['NEW-2'])
  })

  it('ignores new codes that are not present in the reference curriculum courses', () => {
    const data: Homologations = {
      newToOld: { 'NEW-NO-EXISTE': ['OLD-X'] },
      oldToNew: { 'OLD-X': ['NEW-NO-EXISTE'] },
    }

    const result = collectHomologableCourses({
      isOldCurriculum: true,
      homologationsData: data,
      referenceNewCurriculumCourses,
      completedCourses: new Set(),
    })

    expect(result).toEqual([])
  })
})

describe('findCourseCodeLinkedByOldCode', () => {
  it('finds the new code whose value matches the given old code', () => {
    const homologations = new Map([
      ['NEW-1', 'OLD-1'],
      ['NEW-2', 'OLD-2'],
    ])

    expect(findCourseCodeLinkedByOldCode(homologations, 'OLD-2')).toBe('NEW-2')
  })

  it('returns undefined when no entry matches the old code', () => {
    const homologations = new Map([['NEW-1', 'OLD-1']])
    expect(findCourseCodeLinkedByOldCode(homologations, 'NO-EXISTE')).toBeUndefined()
  })
})
