'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { Course } from './types'

const LAYOUT_VERSION = 1
const STORAGE_PREFIX = 'prereq-radar-layout-'

type LayoutEntry = { semester: number; index: number }
type LayoutState = Record<string, LayoutEntry>

type StoredLayout = {
  version: number
  byCourse: LayoutState
}

function readLayout(layoutKey: string): StoredLayout | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${layoutKey}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredLayout
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.version !== LAYOUT_VERSION || typeof parsed.byCourse !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

function persistLayout(layoutKey: string, layout: LayoutState): void {
  if (typeof window === 'undefined') return

  try {
    if (Object.keys(layout).length === 0) {
      localStorage.removeItem(`${STORAGE_PREFIX}${layoutKey}`)
      return
    }

    const payload: StoredLayout = {
      version: LAYOUT_VERSION,
      byCourse: layout,
    }
    localStorage.setItem(`${STORAGE_PREFIX}${layoutKey}`, JSON.stringify(payload))
  } catch {
    // Ignore persistence errors
  }
}

function cleanLayout(layout: LayoutState, allowed: Set<string>): LayoutState {
  const next: LayoutState = {}
  for (const [code, entry] of Object.entries(layout)) {
    if (!allowed.has(code)) continue
    if (typeof entry?.semester !== 'number' || typeof entry?.index !== 'number') continue
    next[code] = { semester: entry.semester, index: entry.index }
  }
  return next
}

type DefaultCourseIndex = {
  semesterByCourse: Map<string, number>
  indexByCourse: Map<string, number>
  orderBySemester: Map<number, string[]>
  semesters: number[]
}

function buildDefaultIndex(courses: Course[]): DefaultCourseIndex {
  const semesterByCourse = new Map<string, number>()
  const indexByCourse = new Map<string, number>()
  const semesterBuckets = new Map<number, string[]>()

  courses.forEach(course => {
    if (course.optionalGroup === 'additional-courses') return
    if (typeof course.semester !== 'number' || Number.isNaN(course.semester)) return
    const bucket = semesterBuckets.get(course.semester) ?? []
    bucket.push(course.code)
    semesterBuckets.set(course.semester, bucket)
  })

  Array.from(semesterBuckets.entries()).forEach(([semester, codes]) => {
    codes.forEach((code, index) => {
      semesterByCourse.set(code, semester)
      indexByCourse.set(code, index)
    })
  })

  const semesters = Array.from(semesterBuckets.keys()).sort((a, b) => a - b)

  return { semesterByCourse, indexByCourse, orderBySemester: semesterBuckets, semesters }
}

function deriveOrders(
  courses: Course[],
  layout: LayoutState,
  defaults: DefaultCourseIndex
): Map<number, string[]> {
  const { semesterByCourse, indexByCourse, orderBySemester } = defaults
  const groups = new Map<number, { code: string; index: number; fallback: number }[]>()

  courses.forEach((course, fallback) => {
    if (course.optionalGroup === 'additional-courses') return
    const baseSemester = semesterByCourse.get(course.code)
    if (typeof baseSemester !== 'number') return
    const layoutEntry = layout[course.code]
    const semester = layoutEntry?.semester ?? baseSemester
    const index = layoutEntry?.index ?? indexByCourse.get(course.code) ?? fallback

    const entries = groups.get(semester) ?? []
    entries.push({ code: course.code, index, fallback })
    groups.set(semester, entries)
  })

  const orders = new Map<number, string[]>()
  Array.from(groups.entries()).forEach(([semester, entries]) => {
    entries.sort((a, b) => {
      if (a.index !== b.index) return a.index - b.index
      return a.fallback - b.fallback
    })
    orders.set(semester, entries.map(item => item.code))
  })

  // Ensure semesters with no user entries still exist with default order
  defaults.semesters.forEach(semester => {
    if (!orders.has(semester)) {
      orders.set(semester, [...(orderBySemester.get(semester) ?? [])])
    }
  })

  return orders
}

function rebuildLayout(
  orders: Map<number, string[]>,
  defaults: DefaultCourseIndex
): LayoutState {
  const next: LayoutState = {}
  const { semesterByCourse, indexByCourse } = defaults

  orders.forEach((codes, semester) => {
    codes.forEach((code, index) => {
      const baseSemester = semesterByCourse.get(code)
      const baseIndex = indexByCourse.get(code)
      if (baseSemester === undefined || baseIndex === undefined) return

      if (semester !== baseSemester || index !== baseIndex) {
        next[code] = { semester, index }
      }
    })
  })

  return next
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

export function useCourseLayout(courses: Course[], layoutKey: string) {
  const defaults = useMemo(() => buildDefaultIndex(courses), [courses])
  const allowedCodes = useMemo(() => new Set(defaults.semesterByCourse.keys()), [defaults])

  const [layout, setLayout] = useState<LayoutState>(() => ({}))

  useEffect(() => {
    const stored = readLayout(layoutKey)
    if (!stored) {
      setLayout({})
      return
    }
    setLayout(cleanLayout(stored.byCourse, allowedCodes))
  }, [layoutKey, allowedCodes])

  useEffect(() => {
    persistLayout(layoutKey, cleanLayout(layout, allowedCodes))
  }, [layout, layoutKey, allowedCodes])

  const laidOutCoursesBySemester = useMemo(() => {
    const orders = deriveOrders(courses, layout, defaults)
    const courseByCode = new Map(courses.map(course => [course.code, course]))
    const record: Record<number, Course[]> = {}
    orders.forEach((codes, semester) => {
      record[semester] = codes
        .map(code => courseByCode.get(code))
        .filter((course): course is Course => !!course)
    })
    return record
  }, [courses, layout, defaults])

  const moveCourse = useCallback(
    (courseCode: string, targetSemester: number, targetIndex: number) => {
      setLayout(prev => {
        const sanitized = cleanLayout(prev, allowedCodes)
        const orders = deriveOrders(courses, sanitized, defaults)
        const currentSemester = (() => {
          const layoutEntry = sanitized[courseCode]
          if (layoutEntry) return layoutEntry.semester
          return defaults.semesterByCourse.get(courseCode)
        })()

        if (currentSemester === undefined) {
          return sanitized
        }

        const sourceList = [...(orders.get(currentSemester) ?? [])]
        const targetList = currentSemester === targetSemester
          ? sourceList
          : [...(orders.get(targetSemester) ?? [])]

        const activeIndex = sourceList.indexOf(courseCode)
        if (activeIndex === -1) {
          return sanitized
        }

        if (currentSemester === targetSemester) {
          const boundedIndex = clamp(targetIndex, 0, sourceList.length - 1)
          const reordered = arrayMove(sourceList, activeIndex, boundedIndex)
          orders.set(currentSemester, reordered)
        } else {
          const updatedSource = sourceList.filter(code => code !== courseCode)
          orders.set(currentSemester, updatedSource)

          const insertion = targetList
          const boundedIndex = clamp(targetIndex, 0, insertion.length)
          insertion.splice(boundedIndex, 0, courseCode)
          orders.set(targetSemester, insertion)
        }

        return rebuildLayout(orders, defaults)
      })
    },
    [allowedCodes, courses, defaults]
  )

  const resetLayout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(`${STORAGE_PREFIX}${layoutKey}`)
    }
    setLayout({})
  }, [layoutKey])

  return {
    laidOutCoursesBySemester,
    moveCourse,
    resetLayout,
  }
}
