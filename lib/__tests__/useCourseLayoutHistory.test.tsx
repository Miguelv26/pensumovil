import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Course } from '@/lib/types'
import { useCourseLayout } from '@/lib/useCourseLayout'

const COURSES: Course[] = [
  { code: 'A', name: 'A', credits: 3, prereq: [], coreq: [], category: ['T'], semester: 1 },
  { code: 'B', name: 'B', credits: 3, prereq: [], coreq: [], category: ['T'], semester: 2 },
]

describe('useCourseLayout history', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
  })

  it('records snapshot and action on move and restores on undo', () => {
    const { result } = renderHook(() => useCourseLayout(COURSES, 'hist-test', 25))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })

    // After move, historyActions should have one record and canUndo true
    expect(result.current.canUndo).toBe(true)
    expect(result.current.historyActions.length).toBe(1)

    // Undo
    act(() => {
      result.current.undoLastMove()
    })

    expect(result.current.canUndo).toBe(false)
    expect(result.current.historyActions.length).toBe(0)

    // Layout restored: B back to semester 2
    const sem1 = (result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)
    const sem2 = (result.current.laidOutCoursesBySemester[2] ?? []).map(c => c.code)
    expect(sem1).toEqual(['A'])
    expect(sem2).toEqual(['B'])
  })

  it('multiple moves produce multiple history entries and undo removes only one', () => {
    const { result } = renderHook(() => useCourseLayout(COURSES, 'hist-test-2', 25))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })
    act(() => {
      result.current.moveCourse('A', 2, 1)
    })

    expect(result.current.historyActions.length).toBe(2)

    act(() => {
      result.current.undoLastMove()
    })

    expect(result.current.historyActions.length).toBe(1)
    expect(result.current.canUndo).toBe(true)
  })
})
