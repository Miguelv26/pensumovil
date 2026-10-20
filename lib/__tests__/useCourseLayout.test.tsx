import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Course } from '@/lib/types'
import { useCourseLayout } from '@/lib/useCourseLayout'

const COURSES: Course[] = [
  {
    code: 'A',
    name: 'Curso A',
    credits: 10,
    prereq: [],
    coreq: [],
    category: ['Test'],
    semester: 1,
  },
  {
    code: 'B',
    name: 'Curso B',
    credits: 10,
    prereq: [],
    coreq: [],
    category: ['Test'],
    semester: 2,
  },
]

const COURSES_WITH_THIRD: Course[] = [
  ...COURSES,
  {
    code: 'C',
    name: 'Curso C',
    credits: 10,
    prereq: [],
    coreq: [],
    category: ['Test'],
    semester: 3,
  },
]

const CHAINED_PREREQ_COURSES: Course[] = [
  {
    code: 'A',
    name: 'Base A',
    credits: 3,
    prereq: [],
    coreq: [],
    category: ['Test'],
    semester: 1,
  },
  {
    code: 'B',
    name: 'Depende de A',
    credits: 3,
    prereq: ['A'],
    coreq: [],
    category: ['Test'],
    semester: 2,
  },
  {
    code: 'C',
    name: 'Depende de B',
    credits: 3,
    prereq: ['B'],
    coreq: [],
    category: ['Test'],
    semester: 3,
  },
]

describe('useCourseLayout credit-cap compatibility', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('blocks move when numeric legacy cap is exceeded', () => {
    const { result } = renderHook(() => useCourseLayout(COURSES, 'layout-legacy-cap', 16))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })

    const semester1Codes = (result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)
    const semester2Codes = (result.current.laidOutCoursesBySemester[2] ?? []).map(c => c.code)

    expect(semester1Codes).toEqual(['A'])
    expect(semester2Codes).toEqual(['B'])
    expect(window.alert).toHaveBeenCalled()
  })

  it('reports the overflow to the callback instead of alerting', () => {
    const onRejected = vi.fn()
    const { result } = renderHook(() => useCourseLayout(COURSES, 'layout-cap-callback', 16, undefined, undefined, onRejected))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })

    expect(onRejected).toHaveBeenCalledWith([{ semester: 1, total: 20, max: 16 }])
    expect(window.alert).not.toHaveBeenCalled()
    expect((result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)).toEqual(['A'])
  })

  it('allows move when dynamic policy returns no normative cap', () => {
    const resolver = () => null
    const { result } = renderHook(() => useCourseLayout(COURSES, 'layout-no-cap', resolver))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })

    const semester1Codes = (result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)

    expect(semester1Codes).toContain('A')
    expect(semester1Codes).toContain('B')
  })

  it('blocks move when dynamic policy cap 25 is exceeded', () => {
    const resolver = () => 25
    const { result } = renderHook(() => useCourseLayout(COURSES_WITH_THIRD, 'layout-cap-25', resolver))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })

    act(() => {
      result.current.moveCourse('C', 1, 2)
    })

    const semester1Codes = (result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)
    const semester3Codes = (result.current.laidOutCoursesBySemester[3] ?? []).map(c => c.code)

    expect(semester1Codes).toContain('A')
    expect(semester1Codes).toContain('B')
    expect(semester1Codes).not.toContain('C')
    expect(semester3Codes).toContain('C')
    expect(window.alert).toHaveBeenCalled()
  })

  it('restores persisted layout state with current storage format', async () => {
    localStorage.setItem(
      'prereq-radar-layout-layout-persisted',
      JSON.stringify({
        version: 2,
        byCourse: {
          B: { semester: 1, index: 1 },
        },
        extraSemesters: [],
        hiddenSemesters: [],
        intersemestrals: [],
      })
    )

    const { result } = renderHook(() => useCourseLayout(COURSES, 'layout-persisted', 25))

    await waitFor(() => {
      const semester1Codes = (result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)
      expect(semester1Codes).toContain('B')
    })
  })

  it('moves dependent chain and creates new semester when a prerequisite is moved forward', () => {
    const { result } = renderHook(() => useCourseLayout(CHAINED_PREREQ_COURSES, 'layout-prereq-chain', 25))

    act(() => {
      result.current.moveCourse('A', 2, 0)
    })

    const semester2Codes = (result.current.laidOutCoursesBySemester[2] ?? []).map(c => c.code)
    const semester3Codes = (result.current.laidOutCoursesBySemester[3] ?? []).map(c => c.code)
    const semester4Codes = (result.current.laidOutCoursesBySemester[4] ?? []).map(c => c.code)

    expect(semester2Codes).toContain('A')
    expect(semester3Codes).toContain('B')
    expect(semester4Codes).toContain('C')
  })
})
