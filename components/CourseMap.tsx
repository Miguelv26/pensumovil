'use client'

import { useMemo, useCallback, useState, useEffect, type ReactNode } from 'react'
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  KeyboardSensor,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  closestCenter,
  useDroppable,
  DragOverlay,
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
  saveHomologations,
} from '@/lib/storage'
import CourseNode from './CourseNode'
import OptionalCourseModal from './OptionalCourseModal'
import HomologationModal from './HomologationModal'
import ReverseHomologationModal from './ReverseHomologationModal'
import ElectivasInfoModal from './ElectivasInfoModal'
import HomologationsCoursesModal from './HomologationsCoursesModal'
import defaultHomologationsData from '@/data/faculties/ingenieria/isis/homologations-isis.json'
import newCurriculumData from '@/data/faculties/ingenieria/isis/courses-isis-2025.json'
import { useCourseLayout } from '@/lib/useCourseLayout'
import type { Homologations } from '@/lib/homologations'

const STATUS_COLORS: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: { bg: '#D1FAE5', border: '#10B981', text: '#065F46' },
  unlocked: { bg: '#DBEAFE', border: '#3B82F6', text: '#1E40AF' },
  locked: { bg: '#F3F4F6', border: '#9CA3AF', text: '#6B7280' },
  'incomplete-electiva': { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
}

const STATUS_COLORS_DARK: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: { bg: '#064E3B', border: '#10B981', text: '#D1FAE5' },
  unlocked: { bg: '#0C2D5C', border: '#60A5FA', text: '#DBEAFE' },
  locked: { bg: '#374151', border: '#6B7280', text: '#E5E7EB' },
  'incomplete-electiva': { bg: '#5A3A1A', border: '#F59E0B', text: '#FEF3C7' },
}

export type CourseMapProps = {
  indexes: Indexes
  storageKey: string
  courses: Course[]
  homologationsData?: any
  onBack?: () => void
}

type SemesterColumnProps = {
  semester: number
  credits: number
  courseCodes: string[]
  hasCourses: boolean
  children: ReactNode
  onMarkSemesterComplete?: (semester: number) => void
  isComplete?: boolean
  width?: number
  isCustom?: boolean
  onRemoveSemester?: (semester: number) => void
  theme?: 'light' | 'dark'
  isIntersemestral?: boolean
  onToggleIntersemestral?: (semester: number) => void
  label?: string
  onMoveLeft?: (semester: number) => void
  onMoveRight?: (semester: number) => void
}

function SemesterColumn({ semester, credits, courseCodes, hasCourses, children, onMarkSemesterComplete, isComplete, width, isCustom, onRemoveSemester, theme, isIntersemestral, onToggleIntersemestral, label, onMoveLeft, onMoveRight }: SemesterColumnProps) {
  const containerId = `semester-${semester}`
  const { setNodeRef, isOver } = useDroppable({ id: containerId })

  return (
    <div
      className="semester-card flex flex-col gap-1 rounded-lg border border-slate-300 shadow-sm"
      style={width ? { width: '100%', maxWidth: width, margin: '0 auto' } : undefined}
    >
      <div className={`flex items-center justify-between border-b border-slate-300 px-3 py-1.5 rounded-t-lg ${
        isIntersemestral ? 'bg-gradient-to-r from-emerald-600 to-teal-600' : 'bg-gradient-to-r from-indigo-600 to-blue-600'
      }`}>
        {onToggleIntersemestral ? (
          <button
            onClick={() => onToggleIntersemestral(semester)}
            className={`text-xs font-bold rounded focus:outline-none focus:ring-2 focus:ring-offset-1 underline decoration-dotted underline-offset-2 transition-colors ${
              theme === 'dark'
                ? 'text-white/90 hover:text-white focus:ring-sky-400 focus:ring-offset-slate-900'
                : 'text-white hover:text-white focus:ring-sky-300 focus:ring-offset-white'
            }`}
            title={isIntersemestral ? 'Quitar intersemestral' : 'Marcar como intersemestral'}
          >
            {label ?? (isIntersemestral ? 'Intersemestral' : `Semestre ${semester}`)}
          </button>
        ) : (
          <span className="text-xs font-bold text-white">{label ?? (isIntersemestral ? 'Intersemestral' : `Semestre ${semester}`)}</span>
        )}
        <div className="flex items-center gap-1.5">
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded text-xs ${
            isIntersemestral ? 'text-emerald-100 bg-emerald-700/40' : 'text-indigo-100 bg-indigo-700/40'
          }`}>{credits} Créditos</span>
          {isCustom && !hasCourses && onMoveLeft && onMoveRight && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onMoveLeft(semester)}
                className={`flex items-center justify-center w-6 h-6 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-indigo-200 border border-indigo-600/60 hover:bg-slate-700 focus:ring-indigo-600/60'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 focus:ring-indigo-300 focus:ring-offset-white'
                }`}
                title="Mover semestre a la izquierda"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                onClick={() => onMoveRight(semester)}
                className={`flex items-center justify-center w-6 h-6 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-indigo-200 border border-indigo-600/60 hover:bg-slate-700 focus:ring-indigo-600/60'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 focus:ring-indigo-300 focus:ring-offset-white'
                }`}
                title="Mover semestre a la derecha"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          )}
          {onMarkSemesterComplete && (
            <button
              onClick={() => onMarkSemesterComplete(semester)}
              className={`flex items-center justify-center w-5 h-5 border-2 rounded transition-all ${
                isComplete 
                  ? 'bg-green-400 border-green-500 hover:bg-green-500' 
                  : 'border-slate-300 hover:border-slate-400'
              }`}
              title="Marcar semestre completo"
            >
              {isComplete ? (
                <svg className="h-3.5 w-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : null}
            </button>
          )}
          {onRemoveSemester && isCustom && (
            <button
              onClick={() => onRemoveSemester(semester)}
              aria-label="Eliminar semestre"
              className={`flex items-center justify-center w-6 h-6 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                theme === 'dark'
                  ? 'bg-red-900/30 text-red-200 border border-red-500/60 hover:bg-red-800/50 hover:text-red-100 focus:ring-red-500/60 focus:ring-offset-0'
                  : 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-300 focus:ring-offset-white'
              }`}
              title="Eliminar este semestre"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M9 6v12M15 6v12M4 6l1 14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2l1-14" />
              </svg>
            </button>
          )}
        </div>
      </div>
      <div
        ref={setNodeRef}
        className={`semester-drop flex flex-row gap-1 px-2 pb-2 pt-1 overflow-x-auto transition-all duration-200 min-h-[90px] ${
          isOver 
            ? (isIntersemestral
                ? 'bg-gradient-to-r from-emerald-100 to-teal-100 ring-2 ring-emerald-500 ring-inset shadow-inner'
                : 'bg-gradient-to-r from-indigo-100 to-blue-100 ring-2 ring-indigo-500 ring-inset shadow-inner')
            : (isIntersemestral
                ? (theme === 'dark' ? 'bg-emerald-900/10' : 'bg-emerald-50/40')
                : 'bg-transparent')
        }`}
      >
        <SortableContext id={containerId} items={courseCodes} strategy={horizontalListSortingStrategy}>
          {hasCourses ? (
            <>
              {children}
            </>
          ) : (
            <div className={`rounded-md border-2 border-dashed py-3 px-4 text-center flex flex-col items-center justify-center gap-0.5 w-full min-h-[80px] transition-all ${
              isOver 
                ? (isIntersemestral ? 'border-emerald-400 bg-emerald-50 scale-105' : 'border-indigo-400 bg-indigo-50 scale-105')
                : 'border-slate-300 bg-slate-50'
            }`}>
              <span className={`text-xs font-semibold ${isOver ? (isIntersemestral ? 'text-emerald-600' : 'text-indigo-600') : 'text-slate-500'}`}>
                {isOver ? '↓ Soltar aquí' : '+'}
              </span>
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  )
}



import { useTheme } from "@/lib/themeContext";

export default function CourseMap({ indexes, storageKey, courses, homologationsData: homologationsDataProp, onBack }: CourseMapProps) {
  // Use prop if provided, otherwise fall back to hardcoded data (for backward compatibility)
  const homologationsData = (homologationsDataProp || defaultHomologationsData) as unknown as Homologations
  const { theme } = useTheme();
  const [completedCourses, setCompletedCourses] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)
  const [optionalChoices, setOptionalChoices] = useState<Map<string, OptionalCourseChoice>>(new Map())
  const [showModal, setShowModal] = useState(false)
  const [modalCourse, setModalCourse] = useState<Course | null>(null)
  const [panelCollapsed, setPanelCollapsed] = useState(true)
  const [showHomologationsModal, setShowHomologationsModal] = useState(false)
  const [infoPanelCollapsed, setInfoPanelCollapsed] = useState(true)
  const [showHomologationModal, setShowHomologationModal] = useState(false)
  const [homologationCourse, setHomologationCourse] = useState<Course | null>(null)
  const [homologations, setHomologations] = useState<Map<string, string>>(new Map())
  const [showReverseHomologationModal, setShowReverseHomologationModal] = useState(false)
  const [reverseHomologationCourse, setReverseHomologationCourse] = useState<Course | null>(null)
  const [homologableCoursesCollapsed, setHomologableCoursesCollapsed] = useState(true)
  const [showElectivasInfo, setShowElectivasInfo] = useState(false)
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
    const completed = getCompletedCourses(storageKey)
    
    // Cargar cursos completados de AMBOS pensums para sincronización bidireccional
    const isNewCurriculum = storageKey.includes('nuevo')
    const thisVersionCompleted = getCompletedCourses(storageKey)
    
    // También cargar del otro pensum
    const otherVersionKey = isNewCurriculum 
      ? storageKey.replace('nuevo', 'antiguo')
      : storageKey.replace('antiguo', 'nuevo')
    const otherVersionCompleted = getCompletedCourses(otherVersionKey)
    
    // Combinar: cursos que estén completados en cualquier pensum
    const mergedCompleted = new Set([...thisVersionCompleted, ...otherVersionCompleted])
    
    // Cargar homologaciones de AMBOS pensums
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    
    // Combinar ambas: merge de los mapas
    const mergedHomologs = new Map(thisVersionHomologs)
    otherVersionHomologs.forEach((value, key) => {
      if (!mergedHomologs.has(key)) {
        mergedHomologs.set(key, value)
      }
    })
    
    setCompletedCourses(mergedCompleted)
    setOptionalChoices(getOptionalChoices(storageKey))
    setHomologations(mergedHomologs)
  }, [storageKey])

  // Create inverse mapping for old curriculum: oldCourse -> newCourse
  const inverseHomologations = useMemo(() => {
    if (!storageKey.includes('antiguo')) return new Map()
    const inverse = new Map<string, string>()
    // homologations: Map<newCode, oldCode>
    // necesitamos: Map<oldCode, newCode>
    homologations.forEach((oldCode, newCode) => {
      inverse.set(oldCode, newCode)
    })
    return inverse
  }, [homologations, storageKey])

  const courseStatuses = useMemo(() => calculateCourseStatuses(completedCourses, indexes), [completedCourses, indexes])

  const { laidOutCoursesBySemester, moveCourse, resetLayout, addNextCustomSemester, customSemesters, removeCustomSemester, intersemestrals, toggleIntersemestral, renameCustomSemester } = useCourseLayout(courses, storageKey)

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

  const displayLabelBySemester = useMemo(() => {
    let count = 0
    const map = new Map<number, string>()
    semesterOrder.forEach(sem => {
      if (intersemestrals?.includes(sem)) {
        map.set(sem, 'Intersemestral')
      } else {
        count += 1
        map.set(sem, `Semestre ${count}`)
      }
    })
    return map
  }, [semesterOrder, intersemestrals])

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
    useSensor(TouchSensor, { 
      activationConstraint: { 
        delay: 5000,
        tolerance: 10
      } 
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleAddSemester = useCallback(() => {
    addNextCustomSemester()
  }, [addNextCustomSemester])

  const handleRemoveSemester = useCallback((semester: number) => {
    const coursesInSemester = laidOutCoursesBySemester[semester] ?? []
    if (coursesInSemester.length > 0) {
      alert('Para eliminar este semestre primero mueve sus cursos a otro semestre.')
      return
    }
    const isCustom = customSemesters.includes(semester)
    if (isCustom) {
      removeCustomSemester(semester)
    } else {
      alert('No puedes eliminar semestres base.')
    }
  }, [laidOutCoursesBySemester, customSemesters, removeCustomSemester])

  // Mover semestres personalizados vacíos ajustando su número para el orden visual
  const moveEmptySemesterLeft = useCallback((semester: number) => {
    const idx = semesterOrder.indexOf(semester)
    if (idx <= 0) return
    const left = semesterOrder[idx - 1]
    const newValue = left - 0.1
    renameCustomSemester(semester, newValue)
  }, [semesterOrder, renameCustomSemester])

  const moveEmptySemesterRight = useCallback((semester: number) => {
    const idx = semesterOrder.indexOf(semester)
    if (idx === -1 || idx >= semesterOrder.length - 1) return
    const right = semesterOrder[idx + 1]
    const newValue = right + 0.1
    renameCustomSemester(semester, newValue)
  }, [semesterOrder, renameCustomSemester])

  const getSemester = useCallback(
    (code: string): number | null => {
      if (semesterByCourse.has(code)) return semesterByCourse.get(code) ?? null
      const course = indexes.courseMap.get(code)
      if (typeof course?.semester === 'number' && !Number.isNaN(course.semester)) return course.semester
      return null
    },
    [semesterByCourse, indexes.courseMap]
  )

  type MoveValidationResult = {
    allowed: boolean
    prereqBlockers: string[]
    coreqBlockers: string[]
  }

  const canMoveCourse = useCallback((course: Course, targetSemester: number): MoveValidationResult => {
    // CBU, CLE, ELEC, Constitución, XXXX - pueden ir a cualquier lado
    if (course.code.startsWith('CBU')) return { allowed: true, prereqBlockers: [], coreqBlockers: [] }
    if (course.code.startsWith('CLE')) return { allowed: true, prereqBlockers: [], coreqBlockers: [] }
    if (course.code.startsWith('ELEC')) return { allowed: true, prereqBlockers: [], coreqBlockers: [] }
    if (course.code.includes('CONSTITUCIÓN')) return { allowed: true, prereqBlockers: [], coreqBlockers: [] }
    if (course.code.includes('XXXX')) return { allowed: true, prereqBlockers: [], coreqBlockers: [] }

    const prereqData = course.prereq?.map(prereqCode => ({
      code: prereqCode,
      semester: getSemester(prereqCode) ?? 0,
    })) ?? []

    const coreqData = course.coreq?.map(coreqCode => ({
      code: coreqCode,
      semester: getSemester(coreqCode) ?? 0,
    })) ?? []

    const prereqBlockers = prereqData
      .filter(item => targetSemester <= item.semester)
      .map(item => item.code)

    const coreqBlockers = coreqData
      .filter(item => targetSemester < item.semester)
      .map(item => item.code)

    const allowed = prereqBlockers.length === 0 && coreqBlockers.length === 0

    return { allowed, prereqBlockers, coreqBlockers }
  }, [getSemester, indexes.courseMap])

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

      // En semestre 6 del pensum viejo solo cuenta uno de Web vs. Sistemas Empresariales (bolsa web-empresarial)
      const webEmpresarialPreferred = (() => {
        const webGroup = coursesInSemester.filter(c => c.optionalGroup === 'web-empresarial')
        if (webGroup.length === 0) return null
        return webGroup.find(c => completedCourses.has(c.code)) ?? webGroup[0]
      })()

      let total = 0
      coursesInSemester.forEach(course => {
        if (course.optionalGroup === 'additional-courses') return

        // Solo contar cursos que están completados
        if (!completedCourses.has(course.code)) return

        if (course.optionalGroup === 'web-empresarial' && webEmpresarialPreferred && course.code !== webEmpresarialPreferred.code) {
          // Solo se cuenta una de las dos (la elegida o la primera de la bolsa)
          return
        }

        const choice = optionalChoices.get(course.code)
        
        // Si la materia está homologando otra O está siendo homologada, cuenta como 3
        const isHomologating = homologations.has(course.code) // curso nuevo homologando uno viejo
        const isHomologated = inverseHomologations.has(course.code) // curso viejo siendo homologado
        
        // Verificar si este curso está siendo reemplazado por otro que fue elegido
        const replacingCourse = replacedByMap.get(course.code) // obtiene el curso que reemplaza a este
        const isBeingReplaced = replacingCourse && completedCourses.has(replacingCourse)
        
        if (isHomologating || isHomologated || isBeingReplaced) {
          total += 3
        } else if (choice?.countAs === 'electiva-prof') {
          // Electiva profesional cuenta como 3
          total += 3
        } else {
          total += course.credits ?? 0
        }
      })
      credits.set(semester, total)
    })
    return credits
  }, [semesterOrder, laidOutCoursesBySemester, replacedByMap, optionalChoices, completedCourses, indexes.courseMap, homologations, inverseHomologations])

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

  const maxCoursesPerSemester = useMemo(() => {
    return Math.max(0, ...semesterOrder.map(sem => (laidOutCoursesBySemester[sem]?.length ?? 0)))
  }, [semesterOrder, laidOutCoursesBySemester])

  const semesterWidth = useMemo(() => {
    // Each card is 140px wide; gap ~8px; include padding and a small drop spacer
    const cardWidth = 140
    const gap = 8
    const paddingX = 16 // px-2 each side
    const dropSpacer = 0 // drop zone + trailing spacer, minimized

    if (maxCoursesPerSemester === 0) return 320

    const totalCards = maxCoursesPerSemester * cardWidth
    const totalGaps = Math.max(0, maxCoursesPerSemester - 1) * gap
    return Math.max(320, totalCards + totalGaps + paddingX + dropSpacer)
  }, [maxCoursesPerSemester])

  const homologableCourses = useMemo(() => {
    if (!storageKey.includes('antiguo')) return []

    // Get all courses from the new curriculum that can be homologated
    // These are courses in homologationsData.newToOld that have equivalents
    const homologableList: Course[] = []
    
    if (homologationsData && homologationsData.newToOld) {
      // For each course in newToOld, check if it's a valid new curriculum course
      Object.keys(homologationsData.newToOld).forEach(newCourseCode => {
        // Find this course in newCurriculumData
        const newCourse = newCurriculumData.courses.find(c => c.code === newCourseCode)
        if (newCourse && !completedCourses.has(newCourseCode)) {
          homologableList.push(newCourse)
        }
      })
    }
    
    return homologableList
  }, [storageKey, homologationsData, completedCourses])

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
        saveOptionalChoices(newChoices, storageKey)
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

      saveCompletedCourses(newCompleted, storageKey)
      setCompletedCourses(newCompleted)
    } else {
      const newCompleted = toggleCourseCompletion(courseCode, storageKey)
      setCompletedCourses(newCompleted)
    }
  }, [storageKey, indexes, completedCourses, optionalChoices])

  const handleMarkSemesterComplete = useCallback((semester: number) => {
    const semesterCourses = laidOutCoursesBySemester[semester] ?? []
    const newCompleted = new Set(completedCourses)
    const isCurrentlyComplete = semesterCourses.every(course => completedCourses.has(course.code))
    
    semesterCourses.forEach(course => {
      // Incluir todos los cursos excepto los que tienen optionalGroup (pero sí incluir ELEC)
      if (!course.optionalGroup || course.code.startsWith('ELEC')) {
        if (isCurrentlyComplete) {
          newCompleted.delete(course.code)
        } else {
          newCompleted.add(course.code)
        }
      }
    })
    
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)
  }, [laidOutCoursesBySemester, completedCourses, storageKey])

  const handleCourseCardClick = useCallback((course: Course) => {
    const status = courseStatuses.get(course.code) ?? 'locked'
    if (status !== 'locked' || course.isHomologable) {
      handleCourseToggle(course.code)
    }
  }, [courseStatuses, handleCourseToggle])

  const handleHomologableToggle = useCallback((courseCode: string) => {
    if (!storageKey.includes('antiguo')) return

    const newCompleted = new Set(completedCourses)

    if (newCompleted.has(courseCode)) {
      newCompleted.delete(courseCode)
      
      // Remover de AMBOS pensums
      removeHomologation(courseCode, storageKey)
      const isNewCurriculum = storageKey.includes('nuevo')
      const otherVersionKey = isNewCurriculum 
        ? storageKey.replace('nuevo', 'antiguo')
        : storageKey.replace('antiguo', 'nuevo')
      removeHomologation(courseCode, otherVersionKey)
      
      // Recargar con merge de ambos
      const thisVersionHomologs = getHomologations(storageKey)
      const otherVersionHomologs = getHomologations(otherVersionKey)
      const mergedHomologs = new Map(thisVersionHomologs)
      otherVersionHomologs.forEach((value, key) => {
        if (!mergedHomologs.has(key)) {
          mergedHomologs.set(key, value)
        }
      })
      setHomologations(mergedHomologs)

      const oldCourseCode = Array.from(homologations.entries()).find(([, newCode]) => newCode === courseCode)?.[0]
      if (oldCourseCode) {
        newCompleted.delete(oldCourseCode)
      }
    } else {
      // Abrir el modal de ReverseHomologationModal para seleccionar la materia vieja
      const newCourse = newCurriculumData.courses.find(c => c.code === courseCode)
      if (newCourse) {
        setReverseHomologationCourse(newCourse)
        setShowReverseHomologationModal(true)
        setShowHomologationsModal(false)
      }
      return
    }

    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)
  }, [completedCourses, storageKey, homologations, setReverseHomologationCourse, setShowReverseHomologationModal, setShowHomologationsModal])

  const handleOptionalChoice = useCallback((courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => {
    const newChoices = new Map(optionalChoices)
    newChoices.set(courseCode, { courseCode, countAs, replacesCourse })
    setOptionalChoices(newChoices)
    saveOptionalChoices(newChoices, storageKey)

    if (replacesCourse && countAs !== 'regular') {
      const newCompleted = new Set(completedCourses)
      newCompleted.add(replacesCourse)
      setCompletedCourses(newCompleted)
      saveCompletedCourses(newCompleted, storageKey)
    }
  }, [optionalChoices, storageKey, completedCourses])

  const handleHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!homologationCourse) return
    const newCompleted = new Set(completedCourses)
    newCompleted.add(homologationCourse.code)
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)

    // Guardar la homologación en AMBOS pensums para sincronización bidireccional
    addHomologation(homologationCourse.code, selectedOldCode, storageKey)
    
    // También guardar en el otro pensum
    const isNewCurriculum = storageKey.includes('nuevo')
    const otherVersionKey = isNewCurriculum 
      ? storageKey.replace('nuevo', 'antiguo')
      : storageKey.replace('antiguo', 'nuevo')
    addHomologation(homologationCourse.code, selectedOldCode, otherVersionKey)

    // Recargar con merge de ambos
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = new Map(thisVersionHomologs)
    otherVersionHomologs.forEach((value, key) => {
      if (!mergedHomologs.has(key)) {
        mergedHomologs.set(key, value)
      }
    })
    setHomologations(mergedHomologs)

    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [homologationCourse, completedCourses, storageKey])

  const handleReverseHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!reverseHomologationCourse) return

    const newCompleted = new Set(completedCourses)
    newCompleted.add(reverseHomologationCourse.code)
    newCompleted.add(selectedOldCode)

    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)

    // Guardar la homologación en AMBOS pensums para sincronización bidireccional
    addHomologation(reverseHomologationCourse.code, selectedOldCode, storageKey)
    
    // También guardar en el otro pensum
    const isNewCurriculum = storageKey.includes('nuevo')
    const otherVersionKey = isNewCurriculum 
      ? storageKey.replace('nuevo', 'antiguo')
      : storageKey.replace('antiguo', 'nuevo')
    addHomologation(reverseHomologationCourse.code, selectedOldCode, otherVersionKey)
    
    // Recargar con merge de ambos
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = new Map(thisVersionHomologs)
    otherVersionHomologs.forEach((value, key) => {
      if (!mergedHomologs.has(key)) {
        mergedHomologs.set(key, value)
      }
    })
    setHomologations(mergedHomologs)

    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [reverseHomologationCourse, completedCourses, storageKey])

  const closeHomologationModal = useCallback(() => {
    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [])

  const closeReverseHomologationModal = useCallback(() => {
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [])

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveDragId(String(event.active.id))
  }, [])

  const handleDragOver = useCallback((event: DragOverEvent) => {
    setOverId(event.over ? String(event.over.id) : null)
  }, [])

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    
    // Limpiar estados visuales
    setActiveDragId(null)
    setOverId(null)
    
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
    const validation = activeCourse ? canMoveCourse(activeCourse, targetSemester) : { allowed: true, prereqBlockers: [], coreqBlockers: [] }

    if (!validation.allowed && activeCourse) {
      const formatList = (codes: string[]) => codes
        .map(code => {
          const c = indexes.courseMap.get(code)
          return c ? `${c.code} - ${c.name}` : code
        })
        .join(', ')

      const parts: string[] = [`No puedes mover "${activeCourse.code}" al semestre ${targetSemester}.`]

      if (validation.prereqBlockers.length) {
        parts.push(`Debe ir después de: ${formatList(validation.prereqBlockers)}.`)
      }
      if (validation.coreqBlockers.length) {
        parts.push(`Debe ir al menos en el mismo semestre que: ${formatList(validation.coreqBlockers)}.`)
      }

      alert(parts.join(' '))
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

      // Si la materia está homologando o siendo homologada, cuenta como 3
      const isHomologating = homologations.has(courseCode)
      const isHomologated = inverseHomologations.has(courseCode)
      
      if (isHomologating || isHomologated) {
        return total + 3
      }

      if (choice?.countAs === 'electiva-prof') {
        return total + 3
      }

      return total + (course.credits || 0)
    }, 0)
  }, [completedCourses, indexes, optionalChoices, replacedByMap, homologations, inverseHomologations])

  const totalCredits = 134

  if (!mounted) {
    return (
      <div className="flex h-[600px] items-center justify-center rounded-lg border border-gray-300 bg-white">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="h-[100svh] bg-slate-100 p-1 flex flex-col overflow-hidden">
      {onBack && (
        <button
          onClick={onBack}
          className="fixed top-6 left-6 z-50 group flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 text-white font-bold shadow-lg transition-all duration-200 hover:scale-105 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
          style={{ textDecoration: 'none' }}
          title="Cambiar pensum"
        >
          <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
          <span>Volver</span>
        </button>
      )}
      <div className="mx-auto flex max-w-full flex-col gap-2 flex-1 overflow-y-auto">
        <div className="top-bar flex items-center justify-between gap-1">
          <button
            onClick={() => setShowHomologationsModal(true)}
            className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-700 shadow hover:bg-gray-100 transition"
            title="Ver homologaciones y cursos adicionales"
          >
            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span>Homologaciones</span>
          </button>
          <button
            onClick={() => setShowElectivasInfo(true)}
            className="flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 px-2 py-1 text-xs font-semibold text-purple-700 shadow hover:bg-purple-100 transition"
            title="Información sobre el pensum y electivas"
          >
            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m-1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Dudas sobre el pensum</span>
          </button>
          <button
            onClick={() => {
              resetLayout();
              const empty = new Set<string>();
              saveCompletedCourses(empty, storageKey);
              setCompletedCourses(empty);
              // Reset optional choices
              const emptyChoices = new Map();
              saveOptionalChoices(emptyChoices, storageKey);
              setOptionalChoices(emptyChoices);
              // Reset homologations
              const emptyHomologations = new Map();
              // Correct function name is saveHomologations (imported from storage)
              saveHomologations(emptyHomologations, storageKey);
              setHomologations(emptyHomologations);
            }}
            className="flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 shadow hover:bg-blue-100 transition"
            title="Formatear pensum (restaurar estado original)"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 2v6h-6" />
              <path d="M3 12a9 9 0 0 1 15-7.7l3 2.1" />
              <path d="M3 22v-6h6" />
              <path d="M21 12a9 9 0 0 1-15 7.7l-3-2.1" />
            </svg>
            <span>Formatear</span>
          </button>
          <div className="flex gap-1 ml-auto">
            <button
              onClick={handleAddSemester}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold shadow transition border ${
                theme === 'dark'
                  ? 'bg-slate-900 border-emerald-700 text-emerald-200 hover:bg-slate-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
              }`}
              title="Agregar un semestre manualmente"
              key={theme} // fuerza el re-render al cambiar tema
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Agregar semestre</span>
            </button>

            <button
              onClick={resetLayout}
              className="flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 shadow hover:bg-indigo-100 transition"
              title="Restablecer orden"
            >
              <span>↻ Restablecer orden</span>

            </button>
            <button
              onClick={() => {
                const empty = new Set<string>()
                saveCompletedCourses(empty, storageKey)
                setCompletedCourses(empty)
              }}
              className="danger-soft flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium shadow transition"
              title="Limpiar todos"
            >
              <span>∅ Limpiar todos</span>

            </button>
          </div>
        </div>



        <div className="flex gap-2 flex-1 overflow-hidden min-h-0 flex-col">
          <main className="flex-1 overflow-y-auto min-h-0">
            <DndContext 
              sensors={sensors} 
              collisionDetection={closestCenter} 
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
            >
              <div className="flex flex-col gap-2">
                {semesterOrder.map(semester => {
                  const semesterCourses = laidOutCoursesBySemester[semester] ?? []
                  const courseCodes = semesterCourses.map(course => course.code)
                  const isComplete = semesterCourses.every(course => completedCourses.has(course.code))
                  const isOverThisSemester = overId === `semester-${semester}` || 
                    semesterCourses.some(c => c.code === overId)
                  const isCustom = !baseSemesters.includes(semester) && customSemesters.includes(semester)
                  const isInter = Array.isArray(intersemestrals) && intersemestrals.includes(semester)
                  return (
    <div
      key={semester}
      className="flex-shrink-0"
      style={{ width: '100%', maxWidth: semesterWidth, margin: '0 auto' }}
    >
                    <SemesterColumn
                      key={semester}
                      semester={semester}
                      credits={semesterCredits.get(semester) ?? 0}
                      courseCodes={courseCodes}
                      hasCourses={semesterCourses.length > 0}
                      isCustom={isCustom}
                      onRemoveSemester={handleRemoveSemester}
                      isIntersemestral={isInter}
                      onToggleIntersemestral={toggleIntersemestral}
                      label={displayLabelBySemester.get(semester)}
                      onMarkSemesterComplete={handleMarkSemesterComplete}
                      isComplete={isComplete}
                      width={semesterWidth}
                      onMoveLeft={isCustom && semesterCourses.length === 0 ? moveEmptySemesterLeft : undefined}
                      onMoveRight={isCustom && semesterCourses.length === 0 ? moveEmptySemesterRight : undefined}
                    >
                      {semesterCourses.map(course => {
                        const status = courseStatuses.get(course.code) ?? 'locked'
                        const choice = optionalChoices.get(course.code)
                        const specialCount = choice && choice.countAs !== 'regular' ? choice.countAs : null
                        const replacedBy = replacedByMap.get(course.code)
                        let homologatedBy: string | undefined
                        
                        // Show homologation badge when viewing old curriculum
                        // using inverse mapping: oldCourse -> newCourse
                        if (storageKey.includes('antiguo') && completedCourses.has(course.code)) {
                          const newCourseCode = inverseHomologations.get(course.code)
                          if (newCourseCode) {
                            homologatedBy = newCourseCode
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
              <DragOverlay dropAnimation={null}>
                {activeDragId ? (() => {
                  const course = indexes.courseMap.get(activeDragId)
                  if (!course) return null
                  const status = courseStatuses.get(activeDragId) ?? 'locked'
                  const choice = optionalChoices.get(activeDragId)
                  const specialCount = choice && choice.countAs !== 'regular' ? choice.countAs : null
                  const replacedBy = replacedByMap.get(activeDragId)
                  let homologatedBy: string | undefined
                  if (storageKey.includes('antiguo') && completedCourses.has(activeDragId)) {
                    const newCourseCode = inverseHomologations.get(activeDragId)
                    if (newCourseCode) {
                      homologatedBy = newCourseCode
                    }
                  }
                  return (
                    <div style={{ cursor: 'grabbing', transform: 'scale(1.05)', opacity: 0.9 }}>
                      <CourseNode
                        course={course}
                        status={status}
                        specialCount={specialCount}
                        replacedBy={replacedBy}
                        homologatedBy={homologatedBy}
                        draggable={false}
                        onClick={() => {}}
                      />
                    </div>
                  )
                })() : null}
              </DragOverlay>
            </DndContext>
          </main>
        </div>

        {/* Info Panel Desplegable en esquina inferior izquierda */}
        <div className="fixed bottom-2 left-2 z-40">
          {!infoPanelCollapsed && (
            <div className={`rounded-lg border shadow-lg p-3 mb-2 max-w-sm ${
              theme === 'dark' 
                ? 'border-gray-700 bg-slate-900' 
                : 'border-gray-200 bg-white'
            }`}>
              <div className={`rounded-lg border-2 p-3 text-center mb-3 ${
                theme === 'dark'
                  ? 'border-indigo-600 bg-gradient-to-r from-indigo-900/30 to-blue-900/30'
                  : 'border-indigo-300 bg-gradient-to-r from-indigo-50 to-blue-50'
              }`}>
                <div className={`text-xs font-semibold ${theme === 'dark' ? 'text-indigo-300' : 'text-indigo-700'}`}>Créditos Completados</div>
                <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-indigo-200' : 'text-indigo-900'}`}>{completedCredits}</div>
                <div className={`mt-1 text-xs ${theme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'}`}>de {totalCredits} créditos totales</div>
                <div className={`mt-2 h-2 w-full rounded-full ${theme === 'dark' ? 'bg-indigo-900/50' : 'bg-indigo-200'}`}>
                  <div
                    className={`h-2 rounded-full transition-all ${theme === 'dark' ? 'bg-indigo-500' : 'bg-indigo-600'}`}
                    style={{ width: `${(completedCredits / totalCredits) * 100}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border-2"
                    style={{ background: (theme === 'dark' ? STATUS_COLORS_DARK : STATUS_COLORS).completed.bg, borderColor: (theme === 'dark' ? STATUS_COLORS_DARK : STATUS_COLORS).completed.border }}
                  />
                  <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                    Completados: <strong className={theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}>{completedCount}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border-2"
                    style={{ background: (theme === 'dark' ? STATUS_COLORS_DARK : STATUS_COLORS).unlocked.bg, borderColor: (theme === 'dark' ? STATUS_COLORS_DARK : STATUS_COLORS).unlocked.border }}
                  />
                  <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                    Disponibles: <strong className={theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}>{unlockedCount}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border-2"
                    style={{ background: (theme === 'dark' ? STATUS_COLORS_DARK : STATUS_COLORS).locked.bg, borderColor: (theme === 'dark' ? STATUS_COLORS_DARK : STATUS_COLORS).locked.border }}
                  />
                  <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                    Bloqueados: <strong className={theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}>{lockedCount}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={() => setInfoPanelCollapsed(!infoPanelCollapsed)}
            className={`flex items-center gap-1 rounded-md border px-3 py-2 text-xs font-semibold shadow-md hover:transition ${
              theme === 'dark'
                ? 'border-indigo-600 bg-indigo-900/40 text-indigo-300 hover:bg-indigo-900/60'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
            title={infoPanelCollapsed ? 'Mostrar estadísticas' : 'Ocultar estadísticas'}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span>{Math.round((completedCredits / totalCredits) * 100)}%</span>
          </button>
        </div>
      </div>

      {showModal && modalCourse && (
        <OptionalCourseModal
          course={modalCourse}
          otherCourse={null}
          availableCLEs={availableCLEs}
          availableElectivas={availableElectivas}
          availableCientificas={availableCientificas}
          completedCourses={completedCourses}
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
          completedCourses={completedCourses}
          alreadyHomologated={new Set(homologations.keys())}
          homologationsData={homologationsData as any}
        />
      )}

      {showReverseHomologationModal && reverseHomologationCourse && (
        <ReverseHomologationModal
          newCourseCode={reverseHomologationCourse.code}
          newCourseName={reverseHomologationCourse.name}
          onConfirm={handleReverseHomologationConfirm}
          onClose={closeReverseHomologationModal}
          completedCourses={completedCourses}
          alreadyHomologated={new Set(homologations.keys())}
          homologationsData={homologationsData as any}
        />
      )}

      {showElectivasInfo && (
        <ElectivasInfoModal
          onClose={() => setShowElectivasInfo(false)}
        />
      )}

      {showHomologationsModal && (
        <HomologationsCoursesModal
          additionalCourses={additionalCourses}
          homologableCourses={homologableCourses}
          completedCourses={completedCourses}
          onCourseToggle={handleCourseToggle}
          onHomologableToggle={handleHomologableToggle}
          onClose={() => setShowHomologationsModal(false)}
          storageKey={storageKey}
        />
      )}
    </div>
  )
}


