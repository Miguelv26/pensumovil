'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { Course } from './types'
import type { ResolveCreditCapByContext } from './types'

const LAYOUT_VERSION = 2
const STORAGE_PREFIX = 'prereq-radar-layout-'

type LayoutEntry = { semester: number; index: number }
type LayoutState = Record<string, LayoutEntry>

export type StoredLayout = {
  version: number
  byCourse: LayoutState
  extraSemesters?: number[]
  hiddenSemesters?: number[]
  intersemestrals?: number[]
}

export function readLayout(layoutKey: string): StoredLayout | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${layoutKey}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredLayout
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.version !== LAYOUT_VERSION || typeof parsed.byCourse !== 'object') return null
    if (parsed.extraSemesters && !Array.isArray(parsed.extraSemesters)) return null
    if (parsed.hiddenSemesters && !Array.isArray(parsed.hiddenSemesters)) return null
    return parsed
  } catch {
    return null
  }
}

function persistLayout(layoutKey: string, layout: LayoutState, extraSemesters: number[], hiddenSemesters: number[], intersemestrals: number[]): void {
  if (typeof window === 'undefined') return

  try {
    if (Object.keys(layout).length === 0) {
      localStorage.removeItem(`${STORAGE_PREFIX}${layoutKey}`)
      return
    }

    const payload: StoredLayout = {
      version: LAYOUT_VERSION,
      byCourse: layout,
      extraSemesters,
      hiddenSemesters,
      intersemestrals,
    }
    localStorage.setItem(`${STORAGE_PREFIX}${layoutKey}`, JSON.stringify(payload))
  } catch {
    // Ignore persistence errors
  }
}

/**
 * Escribe un layout completo (ej. desde un enlace compartido) para un layoutKey dado, con la
 * misma validacion de forma que ya usa readLayout.
 */
export function writeStoredLayout(layoutKey: string, layout: StoredLayout): void {
  if (typeof window === 'undefined') return
  if (!layout || typeof layout !== 'object') return
  if (layout.version !== LAYOUT_VERSION || typeof layout.byCourse !== 'object') return

  try {
    localStorage.setItem(`${STORAGE_PREFIX}${layoutKey}`, JSON.stringify(layout))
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

  // Asegura que semestres sin entradas del usuario sigan existiendo con orden por defecto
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

type EnforcedOrders = {
  orders: Map<number, string[]>
  moves: Array<{ code: string; from: number; to: number }>
}

type ChangeRecord = {
  timestamp: number
  moves: Array<{ code: string; from: number; to: number }>
}

type LayoutSnapshot = {
  layout: LayoutState
  customSemesters: number[]
  hiddenSemesters: number[]
  intersemestrals: number[]
}

type HistoryEntry = {
  snapshot: LayoutSnapshot
  action?: ChangeRecord | null
}

function enforcePrereqOrdering(
  orders: Map<number, string[]>,
  courseByCode: Map<string, Course>,
  shouldIgnorePrereqOrdering?: (course: Course) => boolean
): EnforcedOrders {
  const next = new Map<number, string[]>(
    Array.from(orders.entries()).map(([semester, codes]) => [semester, [...codes]])
  )

  const moves: Array<{ code: string; from: number; to: number }> = []

  const currentSemester = new Map<string, number>()
  next.forEach((codes, semester) => {
    codes.forEach(code => currentSemester.set(code, semester))
  })

  // In acyclic graphs, at most N relaxation passes are needed (N = courses).
  // If there is a prereq cycle in data, this guard prevents an infinite loop.
  const maxPasses = Math.max(1, currentSemester.size)
  let pass = 0
  let changed = true
  while (changed && pass < maxPasses) {
    pass += 1
    changed = false

    for (const [code, semester] of Array.from(currentSemester.entries())) {
      const course = courseByCode.get(code)
      if (!course || !course.prereq?.length) continue
      if (shouldIgnorePrereqOrdering?.(course)) continue

      let maxPrereqSemester = -Infinity
      for (const prereqCode of course.prereq) {
        if (prereqCode === code) continue
        const prereqSemester = currentSemester.get(prereqCode)
        if (prereqSemester === undefined) continue
        if (prereqSemester > maxPrereqSemester) {
          maxPrereqSemester = prereqSemester
        }
      }

      if (maxPrereqSemester === -Infinity) continue

      const requiredSemester = maxPrereqSemester + 1
      if (semester <= maxPrereqSemester) {
        const fromList = next.get(semester) ?? []
        next.set(semester, fromList.filter(item => item !== code))

        const toList = next.get(requiredSemester) ?? []
        toList.push(code)
        next.set(requiredSemester, toList)

        moves.push({ code, from: semester, to: requiredSemester })

        currentSemester.set(code, requiredSemester)
        changed = true
      }
    }
  }

  if (changed && process.env.NODE_ENV !== 'production') {
    // Cyclic prereqs remain unresolved; keep current best-effort layout.
    console.warn('Detected cyclic prerequisites while enforcing layout ordering. Some courses could not be fully reordered.')
  }

  return { orders: next, moves }
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

const DEFAULT_MAX_CREDITS_PER_SEMESTER = 25

type CreditCapInput = number | ResolveCreditCapByContext
type ShouldCountCourseTowardCap = (course: Course) => boolean
type ShouldIgnorePrereqOrdering = (course: Course) => boolean
export type CreditLimitOverflow = { semester: number; total: number; max: number }
type OnMoveRejectedByCreditLimit = (overflow: CreditLimitOverflow[]) => void

export function useCourseLayout(
  courses: Course[],
  layoutKey: string,
  creditCapInput?: CreditCapInput,
  shouldCountCourseTowardCap?: ShouldCountCourseTowardCap,
  shouldIgnorePrereqOrdering?: ShouldIgnorePrereqOrdering,
  // Si se pasa, recibe los semestres que quedarian sobre el maximo (para mostrar el aviso en la
  // UI); si no, se usa alert() como antes.
  onMoveRejectedByCreditLimit?: OnMoveRejectedByCreditLimit,
  // Codigos que pueden aparecer o desaparecer segun el estado (cursos que agrega la transicion
  // 2026-20): su posicion guardada se conserva aunque en este momento no esten.
  persistentCodes?: readonly string[]
) {
  const defaults = useMemo(() => buildDefaultIndex(courses), [courses])
  const persistentKey = persistentCodes?.join('|') ?? ''
  const allowedCodes = useMemo(
    () => new Set([...defaults.semesterByCourse.keys(), ...(persistentKey ? persistentKey.split('|') : [])]),
    [defaults, persistentKey]
  )

  const [layout, setLayout] = useState<LayoutState>(() => ({}))
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([])
  const [futureEntries, setFutureEntries] = useState<HistoryEntry[]>([])
  const [customSemesters, setCustomSemesters] = useState<number[]>([])
  const [hiddenSemesters, setHiddenSemesters] = useState<number[]>([])
  const [intersemestrals, setIntersemestrals] = useState<number[]>([])

  useEffect(() => {
    const stored = readLayout(layoutKey)
    if (!stored) {
      setLayout({})
      setHistoryEntries([])
      setFutureEntries([])
      setCustomSemesters([])
      setHiddenSemesters([])
      setIntersemestrals([])
      return
    }
    setLayout(cleanLayout(stored.byCourse, allowedCodes))
    setHistoryEntries([])
    setFutureEntries([])
    setCustomSemesters(Array.from(new Set((stored.extraSemesters ?? []).filter(n => typeof n === 'number'))))
    setHiddenSemesters(Array.from(new Set((stored.hiddenSemesters ?? []).filter(n => typeof n === 'number'))))
    setIntersemestrals(Array.from(new Set((stored.intersemestrals ?? []).filter(n => typeof n === 'number'))))
  }, [layoutKey, allowedCodes])

  useEffect(() => {
    persistLayout(layoutKey, cleanLayout(layout, allowedCodes), customSemesters, hiddenSemesters, intersemestrals)
  }, [layout, customSemesters, hiddenSemesters, intersemestrals, layoutKey, allowedCodes])

  const laidOutCoursesBySemester = useMemo(() => {
    const courseByCode = new Map(courses.map(course => [course.code, course]))
    const enforcedOrders = enforcePrereqOrdering(deriveOrders(courses, layout, defaults), courseByCode, shouldIgnorePrereqOrdering).orders
    const record: Record<number, Course[]> = {}
    enforcedOrders.forEach((codes, semester) => {
      record[semester] = codes
        .map(code => courseByCode.get(code))
        .filter((course): course is Course => !!course)
    })

    customSemesters.forEach(semester => {
      if (!record[semester]) {
        record[semester] = []
      }
    })
    return record
  }, [courses, layout, defaults, customSemesters, shouldIgnorePrereqOrdering])

  const moveCourse = useCallback(
    (courseCode: string, targetSemester: number, targetIndex: number) => {
      const sanitized = cleanLayout(layout, allowedCodes)
      const orders = deriveOrders(courses, sanitized, defaults)
      const courseByCode = new Map(courses.map(course => [course.code, course]))
      const currentSemester = (() => {
        const layoutEntry = sanitized[courseCode]
        if (layoutEntry) return layoutEntry.semester
        return defaults.semesterByCourse.get(courseCode)
      })()

      if (currentSemester === undefined) {
        return
      }

      const sourceList = [...(orders.get(currentSemester) ?? [])]
      const targetList = currentSemester === targetSemester
        ? sourceList
        : [...(orders.get(targetSemester) ?? [])]

      const activeIndex = sourceList.indexOf(courseCode)
      if (activeIndex === -1) {
        return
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

      const enforcedResult = enforcePrereqOrdering(orders, courseByCode, shouldIgnorePrereqOrdering)

      // Aplicar movimientos dependientes automaticamente para preservar el orden de prerrequisitos.
      // Evitar confirmaciones modales aqui porque pueden interrumpir el flujo de arrastre en algunos entornos.

      const creditTotals = Array.from(enforcedResult.orders.entries()).map(([semester, codes]) => {
        const total = codes.reduce((sum, code) => {
          const c = courseByCode.get(code)
          if (!c) return sum
          if (shouldCountCourseTowardCap && !shouldCountCourseTowardCap(c)) return sum
          return c ? sum + (c.credits ?? 0) : sum
        }, 0)
        return { semester, total }
      })

      const sortedSemesters = Array.from(enforcedResult.orders.keys()).sort((a, b) => a - b)
      const nonIntersemestralOrder = sortedSemesters.filter(semester => !intersemestrals.includes(semester))

      const resolveCap = (semester: number, totalCredits: number): number | null => {
        if (typeof creditCapInput === 'function') {
          const enrollmentIndex = nonIntersemestralOrder.indexOf(semester)
          const enrollmentSemester = enrollmentIndex >= 0 ? enrollmentIndex + 1 : 1
          return creditCapInput({
            semester,
            enrollmentSemester,
            isIntersemestral: intersemestrals.includes(semester),
            totalCredits,
          })
        }

        return creditCapInput ?? DEFAULT_MAX_CREDITS_PER_SEMESTER
      }

      const overLimit = creditTotals
        .map(item => ({
          ...item,
          max: resolveCap(item.semester, item.total),
        }))
        .filter(item => typeof item.max === 'number' && item.total > item.max)

      if (overLimit.length > 0 && onMoveRejectedByCreditLimit) {
        onMoveRejectedByCreditLimit(overLimit.map(item => ({ semester: item.semester, total: item.total, max: item.max as number })))
        return
      }

      if (overLimit.length > 0 && typeof window !== 'undefined') {
        const msg = overLimit
          .map(item => `Semestre del plan ${item.semester}: ${item.total} créditos (máximo ${item.max})`)
          .join('\n')
        alert(`No se puede aplicar el cambio: se supera el máximo de créditos por semestre, incluso estando extracreditado.\n\n${msg}`)
        return
      }

      // Crear registro de acciones (movimientos realizados)
      let createdRecord: ChangeRecord | null = null
      try {
        const primary = { code: courseCode, from: currentSemester!, to: targetSemester }
        const dependent = enforcedResult.moves ? enforcedResult.moves.filter(m => !(m.code === primary.code && m.from === primary.from && m.to === primary.to)) : []
        const record: ChangeRecord = {
          timestamp: Date.now(),
          moves: [primary, ...dependent],
        }
        createdRecord = record
      } catch {
        createdRecord = null
      }

      // Guardar snapshot anterior y su action en una sola entrada para mantener sincronía
      setHistoryEntries(prev => {
        const prevSanitized = cleanLayout(layout, allowedCodes)
        const snapshot: LayoutSnapshot = {
          layout: prevSanitized,
          customSemesters: [...customSemesters],
          hiddenSemesters: [...hiddenSemesters],
          intersemestrals: [...intersemestrals],
        }
        const entry: HistoryEntry = { snapshot, action: createdRecord }
        const next = [...prev.slice(-49), entry]
        return next
      })
      setFutureEntries([])

      // Conserva la posicion de los codigos persistentes que ahora no estan en el mapa.
      const absentPersistent = Object.fromEntries(
        Object.entries(layout).filter(([code]) => allowedCodes.has(code) && !courseByCode.has(code))
      )
      setLayout({ ...absentPersistent, ...rebuildLayout(enforcedResult.orders, defaults) })
    },
    [layout, allowedCodes, courses, defaults, creditCapInput, intersemestrals, shouldCountCourseTowardCap, shouldIgnorePrereqOrdering, onMoveRejectedByCreditLimit]
  )

  const addCustomSemester = useCallback((semester: number) => {
    if (typeof semester !== 'number' || Number.isNaN(semester)) return
    setFutureEntries([])
    setCustomSemesters(prev => {
      const next = Array.from(new Set([...prev, semester]))
      next.sort((a, b) => a - b)
      return next
    })
  }, [])

  const removeCustomSemester = useCallback((semester: number) => {
    setFutureEntries([])
    setCustomSemesters(prev => prev.filter(s => s !== semester))
  }, [])

  // Renombra un semestre personalizado (solo debe usarse cuando está vacío)
  const renameCustomSemester = useCallback((oldSemester: number, newSemester: number) => {
    if (typeof oldSemester !== 'number' || Number.isNaN(oldSemester)) return
    if (typeof newSemester !== 'number' || Number.isNaN(newSemester)) return

    setFutureEntries([])
    setCustomSemesters(prev => {
      const filtered = prev.filter(s => s !== oldSemester)
      const next = Array.from(new Set([...filtered, newSemester]))
      next.sort((a, b) => a - b)
      return next
    })

    // Actualizar intersemestrales/ocultos si aplican
    setIntersemestrals(prev => {
      if (!prev.includes(oldSemester)) return prev
      const updated = prev.filter(s => s !== oldSemester)
      const next = Array.from(new Set([...updated, newSemester]))
      next.sort((a, b) => a - b)
      return next
    })

    setHiddenSemesters(prev => {
      if (!prev.includes(oldSemester)) return prev
      const updated = prev.filter(s => s !== oldSemester)
      const next = Array.from(new Set([...updated, newSemester]))
      next.sort((a, b) => a - b)
      return next
    })
  }, [])

  const addNextCustomSemester = useCallback(() => {
    const lastBase = Math.max(0, ...(defaults.semesters.length ? defaults.semesters : [0]))
    const lastCustom = Math.max(0, ...(customSemesters.length ? customSemesters : [0]))
    const last = Math.max(lastBase, lastCustom)
    let next = last + 1
    setFutureEntries([])
    setCustomSemesters(prev => {
      const candidate = Math.floor(next)
      if (prev.includes(candidate)) return prev
      const merged = [...prev, candidate]
      merged.sort((a, b) => a - b)
      return merged
    })
  }, [defaults.semesters, customSemesters])

  const hideSemester = useCallback((semester: number) => {
    if (typeof semester !== 'number' || Number.isNaN(semester)) return
    setFutureEntries([])
    setHiddenSemesters(prev => {
      const next = Array.from(new Set([...prev, Math.floor(semester)]))
      next.sort((a, b) => a - b)
      return next
    })
  }, [])

  const showSemester = useCallback((semester: number) => {
    setFutureEntries([])
    setHiddenSemesters(prev => prev.filter(s => s !== semester))
  }, [])

  const toggleIntersemestral = useCallback((semester: number) => {
    if (typeof semester !== 'number' || Number.isNaN(semester)) return
    setFutureEntries([])
    setIntersemestrals(prev => {
      // Usar el número exacto del semestre (incluye decimales en semestres personalizados)
      if (prev.includes(semester)) return prev.filter(s => s !== semester)
      const next = [...prev, semester]
      next.sort((a, b) => a - b)
      return next
    })
  }, [])

  const resetLayout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(`${STORAGE_PREFIX}${layoutKey}`)
    }
    setLayout({})
    setHistoryEntries([])
    setFutureEntries([])
    setCustomSemesters([])
    setHiddenSemesters([])
    setIntersemestrals([])
  }, [layoutKey])

  const canUndo = useMemo(() => historyEntries.length > 0, [historyEntries])
  const canRedo = useMemo(() => futureEntries.length > 0, [futureEntries])

  const undoLastMove = useCallback(() => {
    setHistoryEntries(prev => {
      if (prev.length === 0) return prev
      const last = prev[prev.length - 1]

      // Guardar el estado actual (antes de deshacer) en el stack de "futuro" para poder rehacerlo.
      const currentSnapshot: LayoutSnapshot = {
        layout: cleanLayout(layout, allowedCodes),
        customSemesters: [...customSemesters],
        hiddenSemesters: [...hiddenSemesters],
        intersemestrals: [...intersemestrals],
      }
      setFutureEntries(prevFuture => [...prevFuture, { snapshot: currentSnapshot, action: last.action }])

      // Aplicar el snapshot anterior completo
      setLayout(last.snapshot.layout)
      setCustomSemesters(last.snapshot.customSemesters)
      setHiddenSemesters(last.snapshot.hiddenSemesters)
      setIntersemestrals(last.snapshot.intersemestrals)
      return prev.slice(0, prev.length - 1)
    })
  }, [layout, customSemesters, hiddenSemesters, intersemestrals, allowedCodes])

  const redoLastMove = useCallback(() => {
    setFutureEntries(prev => {
      if (prev.length === 0) return prev
      const next = prev[prev.length - 1]

      // Guardar el estado actual (antes de rehacer) de vuelta en el historial de undo.
      const currentSnapshot: LayoutSnapshot = {
        layout: cleanLayout(layout, allowedCodes),
        customSemesters: [...customSemesters],
        hiddenSemesters: [...hiddenSemesters],
        intersemestrals: [...intersemestrals],
      }
      setHistoryEntries(prevHistory => [...prevHistory, { snapshot: currentSnapshot, action: next.action }])

      // Reaplicar el snapshot que se habia deshecho
      setLayout(next.snapshot.layout)
      setCustomSemesters(next.snapshot.customSemesters)
      setHiddenSemesters(next.snapshot.hiddenSemesters)
      setIntersemestrals(next.snapshot.intersemestrals)
      return prev.slice(0, prev.length - 1)
    })
  }, [layout, customSemesters, hiddenSemesters, intersemestrals, allowedCodes])

  const clearHistory = useCallback(() => {
    setHistoryEntries([])
  }, [])

  const historyActions = useMemo(() => historyEntries.map(e => e.action).filter(Boolean) as ChangeRecord[], [historyEntries])
  // Movimientos deshechos que se pueden rehacer, del mas antiguo al mas reciente.
  const futureActions = useMemo(() => futureEntries.map(e => e.action).filter(Boolean) as ChangeRecord[], [futureEntries])

  return {
    laidOutCoursesBySemester,
    moveCourse,
    customSemesters,
    addCustomSemester,
    addNextCustomSemester,
    removeCustomSemester,
    renameCustomSemester,
    hiddenSemesters,
    hideSemester,
    showSemester,
    intersemestrals,
    toggleIntersemestral,
    resetLayout,
    undoLastMove,
    canUndo,
    redoLastMove,
    canRedo,
    historyActions,
    futureActions,
    clearHistory,
  }
}
