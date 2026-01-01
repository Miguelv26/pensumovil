'use client'

import { useMemo, useCallback, useState, useEffect, type ReactNode } from 'react'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  KeyboardSensor,
  DragEndEvent,
  closestCenter,
  useDroppable,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { Course, Indexes, CourseStatus } from '@/lib/types'
import { calculateCourseStatuses } from '@/lib/graph'
import {
  getCompletedCourses,
  toggleCourseCompletion,
  saveCompletedCourses,
  getOptionalChoices,
  saveOptionalChoices,
  OptionalCourseChoice,
  getHomologations,
  addHomologation,
  removeHomologation,
} from '@/lib/storage'
import { CurriculumVersion } from '@/lib/curriculum'
import CourseNode from './CourseNode'
import OptionalCourseModal from './OptionalCourseModal'
import HomologationModal from './HomologationModal'
import ReverseHomologationModal from './ReverseHomologationModal'
import homologationsData from '@/data/homologations.json'
import newCurriculumData from '@/data/courses-2025.json'
import { useCourseLayout } from '@/lib/useCourseLayout'

const STATUS_COLORS: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: { bg: '#D1FAE5', border: '#10B981', text: '#065F46' },
  unlocked: { bg: '#DBEAFE', border: '#3B82F6', text: '#1E40AF' },
  locked: { bg: '#F3F4F6', border: '#9CA3AF', text: '#6B7280' },
  'incomplete-electiva': { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
}

export type CourseMapProps = {
  indexes: Indexes
  curriculumVersion: CurriculumVersion
  courses: Course[]
  onBack?: () => void
}

type SemesterColumnProps = {
  semester: number
  credits: number
  courseCodes: string[]
  hasCourses: boolean
  children: ReactNode
}

function SemesterColumn({ semester, credits, courseCodes, hasCourses, children }: SemesterColumnProps) {
  const containerId = `semester-${semester}`
  const { setNodeRef, isOver } = useDroppable({ id: containerId })

  return (
    <div className="flex flex-col gap-1 rounded-lg border border-slate-300 bg-gradient-to-b from-white to-slate-50 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-300 bg-gradient-to-r from-indigo-600 to-blue-600 px-3 py-1.5 rounded-t-lg">
        <span className="text-xs font-bold text-white">S{semester}</span>
        <span className="text-xs font-bold text-indigo-100 bg-indigo-700/40 px-1.5 py-0.5 rounded text-xs">{credits}cr</span>
      </div>
      <div
        ref={setNodeRef}
        className={`flex flex-row gap-1 px-2 pb-2 pt-1 overflow-x-auto transition-all duration-200 ${
          isOver ? 'bg-indigo-50 ring-1 ring-indigo-400 ring-inset' : 'bg-transparent'
        }`}
      >
        <SortableContext id={containerId} items={courseCodes} strategy={horizontalListSortingStrategy}>
          {hasCourses ? (
            children
          ) : (
            <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 py-3 px-4 text-center flex flex-col items-center gap-0.5 m-auto text-xs w-full">
              <span className="text-xs font-semibold text-slate-500">+</span>
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  )
}

export default function CourseMap({ indexes, curriculumVersion, courses, onBack }: CourseMapProps) {
  const [completedCourses, setCompletedCourses] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)
  const [optionalChoices, setOptionalChoices] = useState<Map<string, OptionalCourseChoice>>(new Map())
  const [showModal, setShowModal] = useState(false)
  const [modalCourse, setModalCourse] = useState<Course | null>(null)
  const [panelCollapsed, setPanelCollapsed] = useState(true)
  const [showHomologationModal, setShowHomologationModal] = useState(false)
  const [homologationCourse, setHomologationCourse] = useState<Course | null>(null)
  const [homologations, setHomologations] = useState<Map<string, string>>(new Map())
  const [showReverseHomologationModal, setShowReverseHomologationModal] = useState(false)
  const [reverseHomologationCourse, setReverseHomologationCourse] = useState<Course | null>(null)
  const [homologableCoursesCollapsed, setHomologableCoursesCollapsed] = useState(true)

  useEffect(() => {
    setMounted(true)
    setCompletedCourses(getCompletedCourses(curriculumVersion))
    setOptionalChoices(getOptionalChoices(curriculumVersion))
    setHomologations(getHomologations(curriculumVersion))
  }, [curriculumVersion])

  const courseStatuses = useMemo(() => calculateCourseStatuses(completedCourses, indexes), [completedCourses, indexes])

  const layoutKey = curriculumVersion === 'old' ? 'courses-old' : 'courses-2025'
  const { laidOutCoursesBySemester, moveCourse, resetLayout } = useCourseLayout(courses, layoutKey)

  const baseSemesters = useMemo(() => {
    const semesters = new Set<number>()
    courses.forEach(course => {
      if (course.optionalGroup === 'additional-courses') return
      if (typeof course.semester === 'number' && !Number.isNaN(course.semester)) {
        semesters.add(course.semester)
      }
    })
    return Array.from(semesters).sort((a, b) => a - b)
  }, [courses])

  const semesterOrder = useMemo(() => {
    const union = new Set<number>(baseSemesters)
    Object.keys(laidOutCoursesBySemester).forEach(key => {
      const semester = Number(key)
      if (!Number.isNaN(semester)) {
        union.add(semester)
      }
    })
    return Array.from(union).sort((a, b) => a - b)
  }, [baseSemesters, laidOutCoursesBySemester])

  const semesterByCourse = useMemo(() => {
    const map = new Map<string, number>()
    semesterOrder.forEach(semester => {
      const list = laidOutCoursesBySemester[semester] ?? []
      list.forEach(course => map.set(course.code, semester))
    })
    return map
  }, [laidOutCoursesBySemester, semesterOrder])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const canMoveCourse = useCallback((course: Course, targetSemester: number): boolean => {
    // CBU, CLE, ELEC, Constitución, XXXX - pueden ir a cualquier lado
    if (course.code.startsWith('CBU')) return true
    if (course.code.startsWith('CLE')) return true
    if (course.code.startsWith('ELEC')) return true
    if (course.code.startsWith('EP')) return true
    if (course.code.includes('CONSTITUCIÓN')) return true
    if (course.code.includes('XXXX')) return true

    // Para otros cursos con requisitos: no pueden moverse a semestre <= requisitos
    if (!course.prereq || course.prereq.length === 0) return true

    // Buscar el semestre más alto de todos los requisitos
    const maxPrereqSemester = Math.max(
      ...course.prereq.map(prereqCode => {
        const prereqCourse = indexes.courseMap.get(prereqCode)
        return prereqCourse?.semester ?? 0
      })
    )

    // No puede moverse a un semestre <= al máximo requisito
    return targetSemester > maxPrereqSemester
  }, [indexes.courseMap])

  const replacedByMap = useMemo(() => {
    const map = new Map<string, string>()
    Array.from(optionalChoices.values()).forEach(choice => {
      if (choice.replacesCourse) {
        map.set(choice.replacesCourse, choice.courseCode)
      }
    })
    return map
  }, [optionalChoices])

  const semesterCredits = useMemo(() => {
    const credits = new Map<number, number>()
    semesterOrder.forEach(semester => {
      const coursesInSemester = laidOutCoursesBySemester[semester] ?? []
      let total = 0
      coursesInSemester.forEach(course => {
        if (course.optionalGroup === 'additional-courses') return
        const replacedBy = replacedByMap.get(course.code)
        if (replacedBy && completedCourses.has(replacedBy)) {
          return
        }
        const choice = optionalChoices.get(course.code)
        if (choice?.countAs === 'electiva-prof' && completedCourses.has(course.code)) {
          total += 3
        } else {
          total += course.credits ?? 0
        }
      })
      credits.set(semester, total)
    })
    return credits
  }, [semesterOrder, laidOutCoursesBySemester, replacedByMap, optionalChoices, completedCourses])

  const availableCLEs = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.code.startsWith('CLE-'))
  }, [indexes])

  const availableElectivas = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.code.startsWith('ELEC-PROF-') || c.code.startsWith('EP-'))
  }, [indexes])

  const availableCientificas = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.code.startsWith('ELEC-CIEN-'))
  }, [indexes])

  const additionalCourses = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.optionalGroup === 'additional-courses')
  }, [indexes])

  const homologableCourses = useMemo(() => {
    const newCourseCodesWithHomologations = Object.keys(homologationsData.newToOld)
    return newCurriculumData.courses
      .filter(c => newCourseCodesWithHomologations.includes(c.code) && c.optionalGroup !== 'additional-courses')
      .sort((a, b) => {
        const semA = a.semester ?? 99
        const semB = b.semester ?? 99
        if (semA !== semB) return semA - semB
        return a.code.localeCompare(b.code)
      })
  }, [])

  const handleCourseToggle = useCallback((courseCode: string) => {
    const course = indexes.courseMap.get(courseCode)
    if (!course) return

    if (course.optionalGroup) {
      const newCompleted = new Set(completedCourses)

      if (newCompleted.has(courseCode)) {
        newCompleted.delete(courseCode)
        const newChoices = new Map(optionalChoices)
        newChoices.delete(courseCode)
        setOptionalChoices(newChoices)
        saveOptionalChoices(newChoices, curriculumVersion)
      } else {
        newCompleted.add(courseCode)

        if (course.optionalGroup === 'additional-courses') {
          setModalCourse(course)
          setShowModal(true)
        } else if (course.optionalGroup === 'web-empresarial') {
          const peerCompleted = Array.from(completedCourses).some(
            code => code !== courseCode && indexes.courseMap.get(code)?.optionalGroup === course.optionalGroup
          )
          if (peerCompleted) {
            setModalCourse(course)
            setShowModal(true)
          }
        }
      }

      saveCompletedCourses(newCompleted, curriculumVersion)
      setCompletedCourses(newCompleted)
    } else {
      const newCompleted = toggleCourseCompletion(courseCode, curriculumVersion)
      setCompletedCourses(newCompleted)
    }
  }, [curriculumVersion, indexes, completedCourses, optionalChoices])

  const handleCourseCardClick = useCallback((course: Course) => {
    const status = courseStatuses.get(course.code) ?? 'locked'
    if (status !== 'locked' || course.isHomologable) {
      handleCourseToggle(course.code)
    }
  }, [courseStatuses, handleCourseToggle])

  const handleHomologableToggle = useCallback((courseCode: string) => {
    const newCompleted = new Set(completedCourses)

    if (newCompleted.has(courseCode)) {
      newCompleted.delete(courseCode)
      removeHomologation(courseCode, curriculumVersion)
      setHomologations(getHomologations(curriculumVersion))

      if (curriculumVersion === 'old') {
        const oldCourseCode = Array.from(homologations.entries()).find(([, newCode]) => newCode === courseCode)?.[0]
        if (oldCourseCode) {
          newCompleted.delete(oldCourseCode)
        }
      }
    } else {
      const course = newCurriculumData.courses.find(c => c.code === courseCode)
      if (!course) return

      if (curriculumVersion === '2025') {
        setHomologationCourse(course)
        setShowHomologationModal(true)
      } else {
        setReverseHomologationCourse(course)
        setShowReverseHomologationModal(true)
      }
      return
    }

    saveCompletedCourses(newCompleted, curriculumVersion)
    setCompletedCourses(newCompleted)
  }, [completedCourses, curriculumVersion, homologations])

  const handleOptionalChoice = useCallback((courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => {
    const newChoices = new Map(optionalChoices)
    newChoices.set(courseCode, { courseCode, countAs, replacesCourse })
    setOptionalChoices(newChoices)
    saveOptionalChoices(newChoices, curriculumVersion)

    if (replacesCourse && countAs !== 'regular') {
      const newCompleted = new Set(completedCourses)
      newCompleted.add(replacesCourse)
      setCompletedCourses(newCompleted)
      saveCompletedCourses(newCompleted, curriculumVersion)
    }
  }, [optionalChoices, curriculumVersion, completedCourses])

  const handleHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!homologationCourse) return
    const newCompleted = new Set(completedCourses)
    newCompleted.add(homologationCourse.code)
    saveCompletedCourses(newCompleted, curriculumVersion)
    setCompletedCourses(newCompleted)

    // Save the homologation mapping (new -> old) for display purposes
    addHomologation(homologationCourse.code, selectedOldCode, curriculumVersion)
    setHomologations(getHomologations(curriculumVersion))

    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [homologationCourse, completedCourses, curriculumVersion])

  const handleReverseHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!reverseHomologationCourse) return
    const newCompleted = new Set(completedCourses)

    newCompleted.add(reverseHomologationCourse.code)
    newCompleted.add(selectedOldCode)

    saveCompletedCourses(newCompleted, curriculumVersion)
    setCompletedCourses(newCompleted)

    // Save the homologation mapping (new -> old)
    addHomologation(reverseHomologationCourse.code, selectedOldCode, curriculumVersion)
    setHomologations(getHomologations(curriculumVersion))

    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [reverseHomologationCourse, completedCourses, curriculumVersion])

  const closeHomologationModal = useCallback(() => {
    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [])

  const closeReverseHomologationModal = useCallback(() => {
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [])

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return

    const activeId = String(active.id)
    const overId = String(over.id)

    if (overId === activeId) return

    const sourceSemester = semesterByCourse.get(activeId)
    if (sourceSemester === undefined) return

    let targetSemester: number | undefined
    let targetIndex: number | undefined

    if (overId.startsWith('semester-')) {
      targetSemester = Number(overId.replace('semester-', ''))
      const targetList = laidOutCoursesBySemester[targetSemester] ?? []
      targetIndex = targetList.length
    } else {
      targetSemester = semesterByCourse.get(overId)
      if (targetSemester === undefined) return
      const targetList = laidOutCoursesBySemester[targetSemester] ?? []
      const overIndex = targetList.findIndex(course => course.code === overId)
      targetIndex = overIndex >= 0 ? overIndex : targetList.length
    }

    if (targetSemester === undefined || targetIndex === undefined) return

    // Validar requisitos
    const activeCourse = indexes.courseMap.get(activeId)
    if (activeCourse && !canMoveCourse(activeCourse, targetSemester)) {
      alert(`No puedes mover "${activeCourse.code}" a un semestre anterior a sus requisitos.`)
      return
    }

    moveCourse(activeId, targetSemester, targetIndex)
  }, [laidOutCoursesBySemester, moveCourse, semesterByCourse, indexes.courseMap, canMoveCourse])

  const isDraggable = useCallback((course: Course) => {
    if (!course.code) return false
    // Todos pueden ser draggables ahora - la validación ocurre en handleDragEnd
    return true
  }, [])

  const completedCount = completedCourses.size
  const unlockedCount = useMemo(() => Array.from(courseStatuses.values()).filter(status => status === 'unlocked').length, [courseStatuses])
  const lockedCount = useMemo(() => Array.from(courseStatuses.values()).filter(status => status === 'locked').length, [courseStatuses])

  const completedCredits = useMemo(() => {
    return Array.from(completedCourses).reduce((total, courseCode) => {
      const course = indexes.courseMap.get(courseCode)
      if (!course) return total

      if (replacedByMap.has(courseCode)) return total

      const choice = optionalChoices.get(courseCode)

      if (course.optionalGroup === 'additional-courses') {
        if (choice?.replacesCourse) {
          return total + (course.credits || 0)
        }
        return total
      }

      if (choice?.countAs === 'electiva-prof') {
        return total + 3
      }

      return total + (course.credits || 0)
    }, 0)
  }, [completedCourses, indexes, optionalChoices, replacedByMap])

  const totalCredits = 134

  if (!mounted) {
    return (
      <div className="flex h-[600px] items-center justify-center rounded-lg border border-gray-300 bg-white">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="h-screen bg-slate-100 p-1 md:p-2 flex flex-col overflow-hidden">
      <div className="mx-auto flex max-w-full flex-col gap-2 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between gap-1">
          {onBack && (
            <button
              onClick={onBack}
              className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow hover:bg-gray-100 transition"
              title="Cambiar pensum"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span className="hidden sm:inline">Pensum</span>
            </button>
          )}
          <button
            onClick={() => setPanelCollapsed(!panelCollapsed)}
            className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow hover:bg-gray-100"
            title={panelCollapsed ? 'Mostrar info' : 'Ocultar info'}
          >
            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="hidden sm:inline">Info</span>
          </button>
          <p className="text-xs text-slate-600 flex-1 text-center">
            Arrastra para organizar
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {!panelCollapsed && (
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm p-2 md:p-3 overflow-y-auto max-h-32 md:max-h-none">
              <div className="rounded-lg border-2 border-indigo-300 bg-gradient-to-r from-indigo-50 to-blue-50 p-3 text-center mb-3">
                <div className="text-xs font-semibold text-indigo-700">Créditos Completados</div>
                <div className="text-2xl font-bold text-indigo-900">{completedCredits}</div>
                <div className="mt-1 text-xs text-indigo-600">de {totalCredits} créditos totales</div>
                <div className="mt-2 h-2 w-full rounded-full bg-indigo-200">
                  <div
                    className="h-2 rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${(completedCredits / totalCredits) * 100}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2 text-xs mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border-2"
                    style={{ background: STATUS_COLORS.completed.bg, borderColor: STATUS_COLORS.completed.border }}
                  />
                  <span className="text-gray-700">
                    Completados: <strong className="text-gray-900">{completedCount}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border-2"
                    style={{ background: STATUS_COLORS.unlocked.bg, borderColor: STATUS_COLORS.unlocked.border }}
                  />
                  <span className="text-gray-700">
                    Disponibles: <strong className="text-gray-900">{unlockedCount}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border-2"
                    style={{ background: STATUS_COLORS.locked.bg, borderColor: STATUS_COLORS.locked.border }}
                  />
                  <span className="text-gray-700">
                    Bloqueados: <strong className="text-gray-900">{lockedCount}</strong>
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600 mb-3">
                <p className="mb-2 leading-relaxed">
                  Haz click en un curso disponible para marcarlo como completado. Usa el ícono ⋮ para arrastrar el curso a otro semestre sin afectar el pensum oficial.
                </p>
                <p className="text-amber-700">
                  <span className="font-bold">?</span> = Materia opcional (elige una)
                </p>
                <p className="text-purple-700">
                  <span className="font-bold">CLE</span> = Cuenta como CLE
                </p>
                <p className="text-green-700">
                  <span className="font-bold">ELEC</span> = Cuenta como Electiva Prof.
                </p>
              </div>

              <button
                onClick={resetLayout}
                className="w-full rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                Restablecer orden
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-2 flex-1 overflow-hidden min-h-0 flex-col lg:flex-row">
          <aside className="lg:w-80 lg:flex-shrink-0 rounded-lg border border-gray-200 bg-white shadow-sm p-3 overflow-y-auto lg:max-h-full max-h-48">
            {additionalCourses.length > 0 && (
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 mb-3">
                <div className="mb-2 flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                  <span className="text-xs font-semibold text-orange-800">Cursos adicionales</span>
                  <span className="text-xs text-orange-700">Fuera del pensum</span>
                </div>
                <div className="space-y-2">
                  {additionalCourses.map(course => {
                    const done = completedCourses.has(course.code)
                    return (
                      <div
                        key={course.code}
                        className="flex items-center justify-between gap-2 rounded-lg border border-orange-100 bg-white p-2 shadow-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-gray-800">{course.name}</div>
                          <div className="text-xs text-gray-600">
                            {course.code} · {course.credits} cr
                          </div>
                        </div>
                        <button
                          onClick={() => handleCourseToggle(course.code)}
                          className={`flex-shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold transition ${
                            done
                              ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                              : 'bg-orange-500 text-white hover:bg-orange-600'
                          }`}
                        >
                          {done ? 'Revisar' : 'Homologar'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {homologableCourses.length > 0 && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 mb-3">
                <button
                  onClick={() => setHomologableCoursesCollapsed(!homologableCoursesCollapsed)}
                  className="flex w-full items-center justify-between rounded p-1 text-left text-xs text-blue-800 hover:bg-blue-100"
                >
                  <span className="font-semibold">Materias homologables</span>
                  <svg
                    className={`h-4 w-4 text-blue-800 transition-transform ${
                      homologableCoursesCollapsed ? '' : 'rotate-180'
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {!homologableCoursesCollapsed && (
                  <div className="mt-2 space-y-2">
                    {homologableCourses.map(course => {
                      const done = completedCourses.has(course.code)
                      return (
                        <div
                          key={course.code}
                          className="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-white p-2 shadow-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-gray-800">{course.name}</div>
                            <div className="text-xs text-gray-600">
                              {course.code} · {course.credits} cr · Sem {course.semester ?? '-'}
                            </div>
                          </div>
                          <button
                            onClick={() => handleHomologableToggle(course.code)}
                            className={`flex-shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold transition ${
                              done
                                ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {done ? 'Quitar' : 'Homologar'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {completedCount > 0 && (
              <button
                onClick={() => {
                  const empty = new Set<string>()
                  saveCompletedCourses(empty, curriculumVersion)
                  setCompletedCourses(empty)
                }}
                className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                Limpiar todos
              </button>
            )}
          </aside>

          <main className="flex-1 overflow-y-auto min-h-0">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <div className="flex flex-col gap-2">
                {semesterOrder.map(semester => {
                  const semesterCourses = laidOutCoursesBySemester[semester] ?? []
                  const courseCodes = semesterCourses.map(course => course.code)
                  return (
    <div key={semester} className="flex-shrink-0 min-w-fit">
                    <SemesterColumn
                      key={semester}
                      semester={semester}
                      credits={semesterCredits.get(semester) ?? 0}
                      courseCodes={courseCodes}
                      hasCourses={semesterCourses.length > 0}
                    >
                      {semesterCourses.map(course => {
                        const status = courseStatuses.get(course.code) ?? 'locked'
                        const choice = optionalChoices.get(course.code)
                        const specialCount = choice && choice.countAs !== 'regular' ? choice.countAs : null
                        const replacedBy = replacedByMap.get(course.code)
                        let homologatedBy: string | undefined
                        if (completedCourses.has(course.code)) {
                          const mapping = homologations.get(course.code)
                          if (mapping) {
                            homologatedBy = mapping
                          }
                        }
                        return (
                          <CourseNode
                            key={course.code}
                            course={course}
                            status={status}
                            specialCount={specialCount}
                            replacedBy={replacedBy}
                            homologatedBy={homologatedBy}
                            draggable={isDraggable(course)}
                            onClick={() => handleCourseCardClick(course)}
                          />
                        )
                      })}
                    </SemesterColumn>
                    </div>
                  )
                })}
              </div>
            </DndContext>
          </main>
        </div>
      </div>

      {showModal && modalCourse && (
        <OptionalCourseModal
          course={modalCourse}
          otherCourse={null}
          availableCLEs={availableCLEs}
          availableElectivas={availableElectivas}
          availableCientificas={availableCientificas}
          onChoice={handleOptionalChoice}
          onClose={() => setShowModal(false)}
        />
      )}

      {showHomologationModal && homologationCourse && (
        <HomologationModal
          newCourseCode={homologationCourse.code}
          newCourseName={homologationCourse.name}
          onConfirm={handleHomologationConfirm}
          onClose={closeHomologationModal}
        />
      )}

      {showReverseHomologationModal && reverseHomologationCourse && (
        <ReverseHomologationModal
          newCourseCode={reverseHomologationCourse.code}
          newCourseName={reverseHomologationCourse.name}
          onConfirm={handleReverseHomologationConfirm}
          onClose={closeReverseHomologationModal}
          alreadyHomologated={new Set(homologations.keys())}
        />
      )}
    </div>
  )
}


