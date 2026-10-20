'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  createEmptyEdits,
  sanitizeCurriculumEdits,
  withAddedCourse,
  withCourseUpdate,
  withRemovedCourse,
  withRevertedCourse,
  hasEdits,
  type CurriculumEdits,
  type CurriculumEditsBase,
  type EditableCourseFields,
} from '@/lib/curriculumEdits'
import type { Course } from '@/lib/types'

export function getCurriculumEditsKey(storageKey: string): string {
  return `prereq-radar-edits-${storageKey}`
}

export function readCurriculumEdits(storageKey: string): CurriculumEdits | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(getCurriculumEditsKey(storageKey))
    return raw ? sanitizeCurriculumEdits(JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

export function writeCurriculumEdits(storageKey: string, edits: CurriculumEdits | null): void {
  if (typeof window === 'undefined') return
  try {
    if (hasEdits(edits)) localStorage.setItem(getCurriculumEditsKey(storageKey), JSON.stringify(edits))
    else localStorage.removeItem(getCurriculumEditsKey(storageKey))
  } catch {
    // localStorage lleno o bloqueado: las ediciones siguen en memoria durante la sesion.
  }
}

/**
 * Estado de las ediciones personales del pensum para un storageKey. `ready` pasa a true despues
 * de leer localStorage en el cliente; hasta entonces `edits` es el patch vacio.
 */
export function useCurriculumEdits(storageKey: string, base: CurriculumEditsBase, officialCourses: Course[]) {
  const [edits, setEdits] = useState<CurriculumEdits>(() => createEmptyEdits(base))
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stored = readCurriculumEdits(storageKey)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratacion desde localStorage, solo en el cliente
    setEdits(stored ? { ...stored, base } : createEmptyEdits(base))
    setReady(true)
    // base se deriva de la ruta, igual que storageKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey])

  const commit = useCallback((update: (current: CurriculumEdits) => CurriculumEdits) => {
    setEdits(current => {
      const next = update(current)
      writeCurriculumEdits(storageKey, next)
      return next
    })
  }, [storageKey])

  const updateCourse = useCallback(
    (code: string, patch: Partial<EditableCourseFields>) => commit(current => withCourseUpdate(current, officialCourses, code, patch)),
    [commit, officialCourses],
  )
  const addCourse = useCallback((course: Course) => commit(current => withAddedCourse(current, course)), [commit])
  const removeCourse = useCallback(
    (code: string) => commit(current => withRemovedCourse(current, officialCourses, code)),
    [commit, officialCourses],
  )
  const revertCourse = useCallback(
    (code: string) => commit(current => withRevertedCourse(current, officialCourses, code)),
    [commit, officialCourses],
  )
  const resetAll = useCallback(() => commit(current => createEmptyEdits(current.base)), [commit])

  return { edits, ready, updateCourse, addCourse, removeCourse, revertCourse, resetAll }
}
