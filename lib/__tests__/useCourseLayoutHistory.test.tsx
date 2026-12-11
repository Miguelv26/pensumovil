import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Course } from '@/lib/types'
import { useCourseLayout } from '@/lib/useCourseLayout'

const COURSES: Course[] = [
  { code: 'A', name: 'A', credits: 3, prereq: [], coreq: [], category: ['T'], semester: 1 },
  { code: 'B', name: 'B', credits: 3, prereq: [], coreq: [], category: ['T'], semester: 2 },
]

// C se agrega solo para los tests de redo que inspeccionan el estado justo despues de un
// movimiento (no despues de deshacerlo): con solo A/B, mover el unico curso de un semestre lo
// deja sin ningun curso propio, y el fallback de deriveOrders() en useCourseLayout.ts repone ahi
// el ocupante original por defecto (bug preexistente, fuera de alcance de redo). Con C fijo en
// el semestre 2, ese semestre nunca queda vacio y el fallback no se dispara.
const COURSES_WITH_SPARE: Course[] = [
  ...COURSES,
  { code: 'C', name: 'C', credits: 3, prereq: [], coreq: [], category: ['T'], semester: 2 },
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

  it('redo re-applies a move that was undone', () => {
    const { result } = renderHook(() => useCourseLayout(COURSES_WITH_SPARE, 'hist-test-redo', 25))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })
    act(() => {
      result.current.undoLastMove()
    })

    expect(result.current.canRedo).toBe(true)

    act(() => {
      result.current.redoLastMove()
    })

    expect(result.current.canRedo).toBe(false)
    expect(result.current.canUndo).toBe(true)
    expect(result.current.historyActions.length).toBe(1)

    const sem1 = (result.current.laidOutCoursesBySemester[1] ?? []).map(c => c.code)
    const sem2 = (result.current.laidOutCoursesBySemester[2] ?? []).map(c => c.code)
    expect(sem1).toEqual(['A', 'B'])
    expect(sem2).toEqual(['C'])
  })

  it('a new move after undo discards the redo stack', () => {
    const { result } = renderHook(() => useCourseLayout(COURSES, 'hist-test-redo-2', 25))

    act(() => {
      result.current.moveCourse('B', 1, 1)
    })
    act(() => {
      result.current.undoLastMove()
    })

    expect(result.current.canRedo).toBe(true)

    act(() => {
      result.current.moveCourse('A', 2, 0)
    })

    expect(result.current.canRedo).toBe(false)
  })

  it('redoLastMove is a safe no-op when there is nothing to redo', () => {
    const { result } = renderHook(() => useCourseLayout(COURSES, 'hist-test-redo-3', 25))

    expect(result.current.canRedo).toBe(false)

    act(() => {
      result.current.redoLastMove()
    })

    expect(result.current.canRedo).toBe(false)
    expect(result.current.canUndo).toBe(false)
  })
})
