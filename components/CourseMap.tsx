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
  closestCenter,
  useDroppable,
  DragOverlay,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Course, Indexes, CurriculumConfig, CurriculumRuleset } from '@/lib/types'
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
  getExtraCreditApproval,
  getNonReformedHighLoadApproval,
  saveExtraCreditApproval,
  saveNonReformedHighLoadApproval,
} from '@/lib/storage'
import CourseNode from './CourseNode'
import OptionalCourseModal from './OptionalCourseModal'
import HomologationModal from './HomologationModal'
import ReverseHomologationModal from './ReverseHomologationModal'
import ElectivasInfoModal from './ElectivasInfoModal'
import { useCourseLayout } from '@/lib/useCourseLayout'
import type { Homologations } from '@/lib/homologations'
import type { ScienceElectivesDataset } from '@/lib/scienceElectives'
import type { EngineeringElectivesDataset } from '@/lib/engineeringElectives'
import {
  canCourseMoveFreely,
  countsTowardConfiguredLoadLimit,
  getCounterpartStorageKey,
  getCurriculumTotalCredits,
  isFlexibleCourse,
  resolveConfiguredCreditCap,
  resolveCurriculumMaxCreditsPerSemester,
} from '@/lib/curriculumConfig'
import {
  mergeHomologationMappings,
  buildInverseHomologationMap,
} from '@/lib/services/homologationService'
import {
  buildReplacedByMap,
  filterAvailableCLEs,
  filterAvailableElectivas,
  filterAvailableCientificas,
  calculateSemesterCreditsByRules,
  calculateCompletedCreditsByRules,
  isProfessionalElectiveCourse,
} from '@/lib/services/optionalCoursesService'
import { getHelpPanelComponent } from '@/lib/helpPanelRegistry'
import {
  resolveScienceElectivesSemester,
} from '@/lib/scienceElectives'
import {
  resolveEngineeringElectivesSemester,
} from '@/lib/engineeringElectives'

type CourseAccent = {
  border: string
  bg: string
  text: string
}

const AREA_ACCENTS: Record<string, CourseAccent> = {
  'programacion y software': { border: '#3b82f6', bg: '#dbeafe', text: '#1e3a8a' },
  'inteligencia artificial (ia)': { border: '#6d28d9', bg: '#ede9fe', text: '#4c1d95' },
  'infraestructura': { border: '#6b2e53', bg: '#f3e8ef', text: '#4a1235' },
  'ciencias de la computacion': { border: '#0f9f74', bg: '#d1fae5', text: '#065f46' },
  'datos': { border: '#3b5c99', bg: '#dbe4f6', text: '#1e3a73' },
  'negocios digitales': { border: '#2eb548', bg: '#dcfce7', text: '#166534' },
  'proyectos': { border: '#2f4258', bg: '#e2e8f0', text: '#1e293b' },
  'electivas profesionales': { border: '#ef5a6f', bg: '#ffe4e8', text: '#9f1239' },
  'fundamentos de ingenieria y ciencias - educacion general': { border: '#7a4a00', bg: '#f3e4cc', text: '#78350f' },
  'complemento de ingenieria': { border: '#4a67a8', bg: '#dbeafe', text: '#1e3a8a' },
}

const normalizeAreaKey = (value: string) => value
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .toLowerCase()
  .trim()

// Alias para normalizar variantes a una clave canonical
const AREA_ALIASES: Record<string, string> = {
  [normalizeAreaKey('inteligencia artificial')]: normalizeAreaKey('inteligencia artificial (ia)'),
}

const resolveAreaAccentKey = (area: string) => {
  const nk = normalizeAreaKey(area)
  return AREA_ALIASES[nk] ?? nk
}

const hexToRgba = (hex: string, alpha: number) => {
  const cleaned = hex.replace('#', '')
  const bigint = parseInt(cleaned.length === 3 ? cleaned.split('').map(c => c + c).join('') : cleaned, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export type CourseMapProps = {
  indexes: Indexes
  storageKey: string
  curriculumConfig?: CurriculumConfig
  helpPanelId?: string | null
  helpPanelRuleset?: CurriculumRuleset
  isOldCurriculum?: boolean
  courses: Course[]
  scienceElectivesData?: ScienceElectivesDataset | null
  engineeringElectivesData?: EngineeringElectivesDataset | null
  homologationsData?: Homologations
  referenceNewCurriculumCourses?: Course[]
  onBack?: () => void
}

type SemesterColumnProps = {
  semester: number
  credits: number
  totalCredits: number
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

function SemesterColumn({ semester, credits, totalCredits, courseCodes, hasCourses, children, onMarkSemesterComplete, isComplete, width, isCustom, onRemoveSemester, theme, isIntersemestral, onToggleIntersemestral, label, onMoveLeft, onMoveRight }: Readonly<SemesterColumnProps>) {
  const containerId = `semester-${semester}`
  const { setNodeRef, isOver } = useDroppable({ id: containerId })

  return (
    <div
      className="semester-card flex min-w-0 flex-col gap-1 rounded-lg border border-slate-300 shadow-sm"
      style={width ? { width: '100%', maxWidth: width, margin: '0 auto' } : undefined}
    >
      <div className={`flex flex-wrap items-center justify-between gap-1 border-b border-slate-300 px-2 py-1.5 sm:gap-1 sm:px-3 rounded-t-lg ${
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
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1">
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded text-xs ${
            isIntersemestral ? 'text-emerald-100 bg-emerald-700/40' : 'text-indigo-100 bg-indigo-700/40'
          } whitespace-nowrap`}>{credits}/{totalCredits} créditos</span>
          {isCustom && onMoveLeft && onMoveRight && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onMoveLeft(semester)}
                className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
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
                className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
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
              className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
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
        className={`semester-drop flex flex-col gap-1 px-2 pb-2 pt-1 transition-all duration-200 min-h-[90px] ${
          isOver 
            ? (isIntersemestral
                ? 'bg-gradient-to-r from-emerald-100 to-teal-100 ring-2 ring-emerald-500 ring-inset shadow-inner'
                : 'bg-gradient-to-r from-indigo-100 to-blue-100 ring-2 ring-indigo-500 ring-inset shadow-inner')
            : (isIntersemestral
                ? (theme === 'dark' ? 'bg-emerald-900/10' : 'bg-emerald-50/40')
                : 'bg-transparent')
        }`}
      >
        <SortableContext id={containerId} items={courseCodes} strategy={verticalListSortingStrategy}>
          {hasCourses ? (
            children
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

export default function CourseMap({ indexes, storageKey, curriculumConfig, helpPanelId, helpPanelRuleset, isOldCurriculum: isOldCurriculumProp, courses, scienceElectivesData, engineeringElectivesData, homologationsData: homologationsDataProp, referenceNewCurriculumCourses, onBack }: Readonly<CourseMapProps>) {
  // Fallback temporal de compatibilidad cuando el padre aun no provee datasets.
  const homologationsData: Homologations = homologationsDataProp ?? { newToOld: {}, oldToNew: {} }
  const newCurriculumCourses = referenceNewCurriculumCourses ?? []
  const { theme } = useTheme();
  const [completedCourses, setCompletedCourses] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)
  const [optionalChoices, setOptionalChoices] = useState<Map<string, OptionalCourseChoice>>(new Map())
  const [showModal, setShowModal] = useState(false)
  const [modalCourse, setModalCourse] = useState<Course | null>(null)
  const [infoPanelCollapsed, setInfoPanelCollapsed] = useState(false)
  const [showHomologationModal, setShowHomologationModal] = useState(false)
  const [homologationCourse, setHomologationCourse] = useState<Course | null>(null)
  const [homologations, setHomologations] = useState<Map<string, string>>(new Map())
  const [showReverseHomologationModal, setShowReverseHomologationModal] = useState(false)
  const [reverseHomologationCourse, setReverseHomologationCourse] = useState<Course | null>(null)
  const [showElectivasInfo, setShowElectivasInfo] = useState(false)
  const [showHistoryPanel, setShowHistoryPanel] = useState(false)
  const [isDragEnabled, setIsDragEnabled] = useState(false)
  const [showAreasPanel, setShowAreasPanel] = useState(true)
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(null)
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [extraCreditApproved, setExtraCreditApproved] = useState(false)
  const [nonReformedHighLoadApproved, setNonReformedHighLoadApproved] = useState(false)
  const [showHelpPanel, setShowHelpPanel] = useState(false)
  const [scienceElectiveSearchQuery, setScienceElectiveSearchQuery] = useState('')

  // Áreas: solo aplican a ciertos pensums (2025 / 2026) — gate the UI and filtering
  const isAreaApplicable = useMemo(() => {
    const rs = String(curriculumConfig?.ruleset ?? '').toLowerCase()
    // Aplica solo a los rulesets de ISIS 2025/2026 (Sistemas)
    const isYear = rs.includes('2025') || rs.includes('2026')
    const isSistemas = rs.includes('isis')
    return isYear && isSistemas
  }, [curriculumConfig?.ruleset])
  // Áreas visibles: fuente configurable por pensum (`curriculumConfig.areas`) o fallback a `AREA_ACCENTS`.
  const areaSource = useMemo(() => {
    // `curriculumConfig.areas` is optional and can be a mapping similar to `AREA_ACCENTS`.
    // Use it when present; otherwise, if applicable, use the global `AREA_ACCENTS`.
    const cfgAny: any = curriculumConfig as any
    if (cfgAny?.areas && typeof cfgAny.areas === 'object' && Object.keys(cfgAny.areas).length > 0) return cfgAny.areas
    return isAreaApplicable ? AREA_ACCENTS : {}
  }, [curriculumConfig, isAreaApplicable])

  const areaKeys = useMemo(() => Object.keys(areaSource), [areaSource])
  const allAreasNormalized = useMemo(() => new Set(areaKeys.map(k => resolveAreaAccentKey(k))), [areaKeys])
  const [selectedAreas, setSelectedAreas] = useState<Set<string>>(() => new Set(allAreasNormalized))

  const toggleArea = useCallback((area: string) => {
    const key = resolveAreaAccentKey(area)
    setSelectedAreas(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const selectAllAreas = useCallback(() => setSelectedAreas(new Set(allAreasNormalized)), [allAreasNormalized])
  const clearAllAreas = useCallback(() => setSelectedAreas(new Set()), [])

  const HelpPanelComponent = useMemo(
    () => getHelpPanelComponent(helpPanelId ?? curriculumConfig?.helpPanel ?? null),
    [helpPanelId, curriculumConfig?.helpPanel]
  )

  const isOldCurriculum = isOldCurriculumProp ?? curriculumConfig?.isOldCurriculum ?? false

  const otherVersionKey = useMemo(
    () => getCounterpartStorageKey(storageKey, curriculumConfig),
    [storageKey, curriculumConfig]
  )

  useEffect(() => {
    setMounted(true)
    
    // Cargar cursos completados de AMBOS pensums para sincronización bidireccional
    const thisVersionCompleted = getCompletedCourses(storageKey)
    
    // También cargar del otro pensum
    const otherVersionCompleted = getCompletedCourses(otherVersionKey)
    
    // Combinar: cursos que estén completados en cualquier pensum
    const mergedCompleted = new Set([...thisVersionCompleted, ...otherVersionCompleted])
    
    // Cargar homologaciones de AMBOS pensums
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    
    setCompletedCourses(mergedCompleted)
    setOptionalChoices(getOptionalChoices(storageKey))
    setHomologations(mergedHomologs)
    setExtraCreditApproved(getExtraCreditApproval(storageKey))
    setNonReformedHighLoadApproved(getNonReformedHighLoadApproval(storageKey))
  }, [storageKey, otherVersionKey])

  useEffect(() => {
    if (selectedCourseCode && !indexes.courseMap.has(selectedCourseCode)) {
      setSelectedCourseCode(null)
    }
  }, [selectedCourseCode, indexes.courseMap])

  // Crear mapeo inverso para pensum antiguo: cursoAntiguo -> cursoNuevo
  const inverseHomologations = useMemo(() => {
    return buildInverseHomologationMap(homologations, isOldCurriculum)
  }, [homologations, isOldCurriculum])

  const replacedByMap = useMemo(() => {
    return buildReplacedByMap(optionalChoices)
  }, [optionalChoices])

  const courseStatuses = useMemo(() => calculateCourseStatuses(completedCourses, indexes), [completedCourses, indexes])

  const maxCreditsPerSemester = resolveCurriculumMaxCreditsPerSemester(storageKey, curriculumConfig)

  const resolveCreditCapByContext = useCallback((context: {
    semester: number
    enrollmentSemester: number
    isIntersemestral: boolean
    totalCredits: number
    hasExtraCreditApproval?: boolean
    hasNonReformedHighLoadApproval?: boolean
  }) => {
    // Preferir politica explicita desde curriculum config; mantener fallback numerico por compatibilidad.
    return resolveConfiguredCreditCap({
      curriculumConfig,
      storageKey,
      context: {
        ...context,
        hasExtraCreditApproval: extraCreditApproved,
        hasNonReformedHighLoadApproval: nonReformedHighLoadApproved,
      },
    })
  }, [curriculumConfig, storageKey, extraCreditApproved, nonReformedHighLoadApproved])

  const handleToggleExtraCreditApproval = useCallback(() => {
    setExtraCreditApproved(prev => {
      const next = !prev
      saveExtraCreditApproval(next, storageKey)
      return next
    })
  }, [storageKey])

  const handleToggleNonReformedHighLoadApproval = useCallback(() => {
    setNonReformedHighLoadApproved(prev => {
      const next = !prev
      saveNonReformedHighLoadApproval(next, storageKey)
      return next
    })
  }, [storageKey])

  const shouldCountCourseTowardCap = useCallback((course: Course) => {
    return countsTowardConfiguredLoadLimit({
      course,
      curriculumConfig,
    })
  }, [curriculumConfig])

  const canIgnorePrerequisitesForMovement = useCallback((course: Course) => {
    if (!isOldCurriculum) return false

    const isHomologatedInOldCurriculum = completedCourses.has(course.code) && inverseHomologations.has(course.code)
    const isReplacedInOldCurriculum = completedCourses.has(course.code) && replacedByMap.has(course.code)

    return isHomologatedInOldCurriculum || isReplacedInOldCurriculum
  }, [isOldCurriculum, completedCourses, inverseHomologations, replacedByMap])

  const { laidOutCoursesBySemester, moveCourse, resetLayout, addNextCustomSemester, customSemesters, removeCustomSemester, intersemestrals, toggleIntersemestral, renameCustomSemester, undoLastMove, canUndo, historyActions, clearHistory } = useCourseLayout(
    courses,
    storageKey,
    curriculumConfig ? resolveCreditCapByContext : maxCreditsPerSemester,
    curriculumConfig ? shouldCountCourseTowardCap : undefined,
    canIgnorePrerequisitesForMovement
  )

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

  // Configuracion de drag:
  // - PointerSensor: mouse/trackpad (incluye touchpad en laptop).
  // - TouchSensor: pantallas tactiles (celular/tablet).
  // Puedes ajustar por sensor:
  // - delay (ms): tiempo minimo de presion antes de empezar a arrastrar.
  // - tolerance (px): cuanto puede moverse el dedo/cursor durante ese delay sin activar drag.
  // Si en touchpad se mueve por error, sube delay y/o tolerance en PointerSensor.
  const sensors = useSensors(
    useSensor(PointerSensor, { 
      // Para mouse/touchpad: sensibilidad reducida para activar arrastres más fácilmente.
      activationConstraint: isDragEnabled ? { 
        delay: 80,
        tolerance: 5
      } : { 
        delay: 500,
        tolerance: 50
      } 
    }),
    useSensor(TouchSensor, { 
      // Para pantallas tactiles: sensibilidad reducida cuando está habilitado.
      activationConstraint: isDragEnabled ? { 
        delay: 150,
        tolerance: 8
      } : { 
        delay: 500,
        tolerance: 50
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
    if (canCourseMoveFreely(course, curriculumConfig) || canIgnorePrerequisitesForMovement(course)) {
      return { allowed: true, prereqBlockers: [], coreqBlockers: [] }
    }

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
  }, [getSemester, curriculumConfig, canIgnorePrerequisitesForMovement])

  const coursesFromIndex = useMemo(() => Array.from(indexes.courseMap.values()), [indexes])

  const semesterCredits = useMemo(() => {
    return calculateSemesterCreditsByRules({
      semesterOrder,
      laidOutCoursesBySemester,
      completedCourses,
      optionalChoices,
      homologations,
      inverseHomologations,
      replacedByMap,
    })
  }, [semesterOrder, laidOutCoursesBySemester, replacedByMap, optionalChoices, completedCourses, homologations, inverseHomologations])

  const semesterTotalCredits = useMemo(() => {
    const totals = new Map<number, number>()

    semesterOrder.forEach(semester => {
      const coursesInSemester = laidOutCoursesBySemester[semester] ?? []
      const total = coursesInSemester.reduce((sum, course) => {
        if (course.optionalGroup === 'additional-courses') return sum
        return sum + (course.credits ?? 0)
      }, 0)
      totals.set(semester, total)
    })

    return totals
  }, [semesterOrder, laidOutCoursesBySemester])

  const availableCLEs = useMemo(() => {
    return filterAvailableCLEs(coursesFromIndex, curriculumConfig)
  }, [coursesFromIndex, curriculumConfig])

  const availableElectivas = useMemo(() => {
    return filterAvailableElectivas(coursesFromIndex, curriculumConfig)
  }, [coursesFromIndex, curriculumConfig])

  const availableCientificas = useMemo(() => {
    return filterAvailableCientificas(coursesFromIndex, curriculumConfig)
  }, [coursesFromIndex, curriculumConfig])

  const scienceElectivesSemester = useMemo(() => {
    return resolveScienceElectivesSemester(curriculumConfig?.ruleset, scienceElectivesData)
  }, [curriculumConfig?.ruleset, scienceElectivesData])

  const isScientificElectiveCode = useCallback((code: string) => {
    return code.startsWith('ELEC-CIEN-')
  }, [])

  const isEngineeringElectiveCode = useCallback((code: string) => {
    return code === 'ELEC-ING' || code.startsWith('ELEC-ING-')
  }, [])

  const isPairableProfessionalElective = useCallback((course: Course) => {
    return isProfessionalElectiveCourse(course, curriculumConfig) && course.credits === 2
  }, [curriculumConfig])

  const cleCodes = useMemo(() => new Set(availableCLEs.map(course => course.code)), [availableCLEs])

  const isGroupableCLE = useCallback((course: Course) => {
    return cleCodes.has(course.code) && course.credits === 1
  }, [cleCodes])

  const engineeringElectivesSemester = useMemo(() => {
    return resolveEngineeringElectivesSemester(curriculumConfig?.ruleset, engineeringElectivesData)
  }, [curriculumConfig?.ruleset, engineeringElectivesData])

  const scienceElectiveNameByCode = useMemo(() => {
    const map = new Map<string, string>()
    if (!scienceElectivesData?.semesters) return map

    Object.values(scienceElectivesData.semesters).forEach(candidates => {
      candidates.forEach(candidate => {
        if (!map.has(candidate.code)) {
          map.set(candidate.code, candidate.name)
        }
      })
    })

    return map
  }, [scienceElectivesData])

  const engineeringElectiveNameByCode = useMemo(() => {
    const map = new Map<string, string>()
    if (!engineeringElectivesData?.semesters) return map

    Object.values(engineeringElectivesData.semesters).forEach(candidates => {
      candidates.forEach(candidate => {
        if (!map.has(candidate.code)) {
          map.set(candidate.code, candidate.name)
        }
      })
    })

    return map
  }, [engineeringElectivesData])

  const resolveChoiceForCourse = useCallback((course: Course) => {
    const directChoice = optionalChoices.get(course.code)
    if (directChoice) return directChoice

    return undefined
  }, [optionalChoices])

  const resolveUnifiedCompletionCodes = useCallback((courseCode: string) => {
    const course = indexes.courseMap.get(courseCode)
    if (!course) return [courseCode]

    if (course.optionalGroup === 'web-empresarial') {
      const webGroupCodes = Array.from(indexes.courseMap.values())
        .filter(item => item.optionalGroup === 'web-empresarial')
        .map(item => item.code)
      return webGroupCodes.length > 0 ? webGroupCodes : [courseCode]
    }

    const semester = semesterByCourse.get(courseCode)
    if (semester === undefined) return [courseCode]

    const semesterCourses = laidOutCoursesBySemester[semester] ?? []
    const position = semesterCourses.findIndex(item => item.code === courseCode)
    if (position < 0) return [courseCode]

    if (isPairableProfessionalElective(course)) {
      const prev = semesterCourses[position - 1]
      if (prev && isPairableProfessionalElective(prev)) {
        return [prev.code, courseCode]
      }
      const next = semesterCourses[position + 1]
      if (next && isPairableProfessionalElective(next)) {
        return [courseCode, next.code]
      }
    }

    if (isGroupableCLE(course)) {
      let start = position
      while (start - 1 >= 0 && isGroupableCLE(semesterCourses[start - 1])) {
        start -= 1
      }

      let end = position
      while (end + 1 < semesterCourses.length && isGroupableCLE(semesterCourses[end + 1])) {
        end += 1
      }

      const segment = semesterCourses.slice(start, end + 1)
      for (let chunkStart = 0; chunkStart < segment.length; chunkStart += 4) {
        const chunk = segment.slice(chunkStart, chunkStart + 4)
        if (chunk.some(item => item.code === courseCode)) {
          return chunk.map(item => item.code)
        }
      }
    }

    return [courseCode]
  }, [indexes.courseMap, semesterByCourse, laidOutCoursesBySemester, isPairableProfessionalElective, isGroupableCLE])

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

  const handleProfessionalElectivePairToggle = useCallback((firstCode: string, secondCode: string) => {
    const nextCompleted = new Set(completedCourses)
    const bothCompleted = nextCompleted.has(firstCode) && nextCompleted.has(secondCode)

    if (bothCompleted) {
      nextCompleted.delete(firstCode)
      nextCompleted.delete(secondCode)
    } else {
      nextCompleted.add(firstCode)
      nextCompleted.add(secondCode)
    }

    saveCompletedCourses(nextCompleted, storageKey)
    setCompletedCourses(nextCompleted)
  }, [completedCourses, storageKey])

  const handleUnifiedGroupToggle = useCallback((courseCodes: string[]) => {
    if (courseCodes.length === 0) return

    const canToggleAll = courseCodes.every(code => {
      const status = courseStatuses.get(code) ?? 'locked'
      const course = indexes.courseMap.get(code)
      return status !== 'locked' || Boolean(course?.isHomologable)
    })
    if (!canToggleAll) return

    const nextCompleted = new Set(completedCourses)
    const allCompleted = courseCodes.every(code => nextCompleted.has(code))

    if (allCompleted) {
      courseCodes.forEach(code => nextCompleted.delete(code))
      const nextChoices = new Map(optionalChoices)
      let removedAnyChoice = false
      courseCodes.forEach(code => {
        if (nextChoices.delete(code)) removedAnyChoice = true
      })
      if (removedAnyChoice) {
        setOptionalChoices(nextChoices)
        saveOptionalChoices(nextChoices, storageKey)
      }
    } else {
      courseCodes.forEach(code => nextCompleted.add(code))
    }

    saveCompletedCourses(nextCompleted, storageKey)
    setCompletedCourses(nextCompleted)
  }, [courseStatuses, indexes.courseMap, completedCourses, optionalChoices, storageKey])

  const handleMarkSemesterComplete = useCallback((semester: number) => {
    const semesterCourses = laidOutCoursesBySemester[semester] ?? []
    const newCompleted = new Set(completedCourses)
    const isCurrentlyComplete = semesterCourses.every(course => completedCourses.has(course.code))
    
    semesterCourses.forEach(course => {
      if (isFlexibleCourse(course, curriculumConfig)) {
        if (isCurrentlyComplete) {
          newCompleted.delete(course.code)
        } else {
          newCompleted.add(course.code)
        }
      }
    })
    
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)
  }, [laidOutCoursesBySemester, completedCourses, storageKey, curriculumConfig])

  const handleCourseCardClick = useCallback((course: Course) => {
    const status = courseStatuses.get(course.code) ?? 'locked'
    if (status !== 'locked' || course.isHomologable) {
      handleCourseToggle(course.code)
    }
  }, [courseStatuses, handleCourseToggle])

  const handleOptionalChoice = useCallback((courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => {
    const newChoices = new Map(optionalChoices)
    newChoices.set(courseCode, { courseCode, countAs, replacesCourse })
    setOptionalChoices(newChoices)
    saveOptionalChoices(newChoices, storageKey)

    if (replacesCourse && countAs !== 'regular') {
      const newCompleted = new Set(completedCourses)
      resolveUnifiedCompletionCodes(replacesCourse).forEach(code => newCompleted.add(code))
      setCompletedCourses(newCompleted)
      saveCompletedCourses(newCompleted, storageKey)
    }
  }, [optionalChoices, storageKey, completedCourses, resolveUnifiedCompletionCodes])

  const handleHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!homologationCourse) return
    const newCompleted = new Set(completedCourses)
    resolveUnifiedCompletionCodes(homologationCourse.code).forEach(code => newCompleted.add(code))
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)

    // Guardar la homologación en AMBOS pensums para sincronización bidireccional
    addHomologation(homologationCourse.code, selectedOldCode, storageKey)
    
    // También guardar en el otro pensum
    addHomologation(homologationCourse.code, selectedOldCode, otherVersionKey)

    // Recargar con merge de ambos
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    setHomologations(mergedHomologs)

    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [homologationCourse, completedCourses, storageKey, otherVersionKey, resolveUnifiedCompletionCodes])

  const handleReverseHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!reverseHomologationCourse) return

    const newCompleted = new Set(completedCourses)
    resolveUnifiedCompletionCodes(reverseHomologationCourse.code).forEach(code => newCompleted.add(code))
    newCompleted.add(selectedOldCode)

    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)

    // Guardar la homologación en AMBOS pensums para sincronización bidireccional
    addHomologation(reverseHomologationCourse.code, selectedOldCode, storageKey)
    
    // También guardar en el otro pensum
    addHomologation(reverseHomologationCourse.code, selectedOldCode, otherVersionKey)
    
    // Recargar con merge de ambos
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    setHomologations(mergedHomologs)

    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [reverseHomologationCourse, completedCourses, storageKey, otherVersionKey, resolveUnifiedCompletionCodes])

  const closeHomologationModal = useCallback(() => {
    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [])

  const closeReverseHomologationModal = useCallback(() => {
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [])

  const handleFormat = useCallback(() => {
    resetLayout()
    const empty = new Set<string>()
    saveCompletedCourses(empty, storageKey)
    setCompletedCourses(empty)

    const emptyChoices = new Map<string, OptionalCourseChoice>()
    saveOptionalChoices(emptyChoices, storageKey)
    setOptionalChoices(emptyChoices)

    const emptyHomologations = new Map<string, string>()
    saveHomologations(emptyHomologations, storageKey)
    setHomologations(emptyHomologations)
  }, [resetLayout, storageKey])

  const handleClearAll = useCallback(() => {
    const empty = new Set<string>()
    saveCompletedCourses(empty, storageKey)
    setCompletedCourses(empty)
  }, [storageKey])

  const handleDragStart = useCallback((event: DragStartEvent) => {
    if (!isDragEnabled) return
    setActiveDragId(String(event.active.id))
  }, [isDragEnabled])

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    
    // Limpiar estados visuales
    setActiveDragId(null)
    
    if (!isDragEnabled || !over) return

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
  }, [isDragEnabled, laidOutCoursesBySemester, moveCourse, semesterByCourse, indexes.courseMap, canMoveCourse])

  const isDraggable = useCallback((course: Course) => {
    if (!course.code) return false
    // Todos pueden ser draggables ahora - la validación ocurre en handleDragEnd
    return true
  }, [])

  const completedCount = completedCourses.size
  const unlockedCount = useMemo(() => Array.from(courseStatuses.values()).filter(status => status === 'unlocked').length, [courseStatuses])
  const lockedCount = useMemo(() => Array.from(courseStatuses.values()).filter(status => status === 'locked').length, [courseStatuses])

  const completedCredits = useMemo(() => {
    return calculateCompletedCreditsByRules({
      completedCourses,
      courseMap: indexes.courseMap,
      optionalChoices,
      replacedByMap,
      homologations,
      inverseHomologations,
    })
  }, [completedCourses, indexes.courseMap, optionalChoices, replacedByMap, homologations, inverseHomologations])

  const totalCredits = useMemo(() => getCurriculumTotalCredits(courses, curriculumConfig), [courses, curriculumConfig])
  const progressPercent = totalCredits > 0 ? Math.min(100, Math.round((completedCredits / totalCredits) * 100)) : 0
  const reformStatusLabel = curriculumConfig?.reformStatus === 'reformed' ? 'Plan reformado' : 'Plan no reformado'
  const progressCareerLabel = useMemo(() => {
    const ruleset = curriculumConfig?.ruleset?.toLowerCase() ?? ''
    if (ruleset.includes('isis')) return 'Ingeniería de Sistemas'
    return 'la carrera'
  }, [curriculumConfig?.ruleset])

  const selectedCourse = useMemo(() => {
    if (selectedCourseCode) {
      return indexes.courseMap.get(selectedCourseCode) ?? null
    }

    const firstUnlocked = courses.find(course => {
      const status = courseStatuses.get(course.code) ?? 'locked'
      return status !== 'locked'
    })

    return firstUnlocked ?? courses[0] ?? null
  }, [selectedCourseCode, indexes.courseMap, courses, courseStatuses])

  const selectedCourseStatus = selectedCourse
    ? (courseStatuses.get(selectedCourse.code) ?? 'locked')
    : 'locked'

  const scienceElectiveSemesters = useMemo(() => {
    if (!scienceElectivesData?.semesters) return [] as Array<{ semester: string; candidates: Array<{ code: string; name: string }> }>

    return Object.entries(scienceElectivesData.semesters)
      .map(([semester, candidates]) => ({ semester, candidates }))
      .sort((a, b) => b.semester.localeCompare(a.semester))
  }, [scienceElectivesData])

  const filteredScienceElectiveSemesters = useMemo(() => {
    const normalizedQuery = scienceElectiveSearchQuery.trim().toLowerCase()
    if (!normalizedQuery) return scienceElectiveSemesters

    return scienceElectiveSemesters
      .map(({ semester, candidates }) => {
        const filteredCandidates = candidates.filter(candidate => {
          const code = candidate.code.toLowerCase()
          const name = candidate.name.toLowerCase()
          return code.includes(normalizedQuery) || name.includes(normalizedQuery)
        })

        return {
          semester,
          candidates: filteredCandidates,
        }
      })
      .filter(group => group.candidates.length > 0)
  }, [scienceElectiveSemesters, scienceElectiveSearchQuery])

  const engineeringElectiveSemesters = useMemo(() => {
    if (!engineeringElectivesData?.semesters) return [] as Array<{ semester: string; candidates: Array<{ code: string; name: string }> }>

    return Object.entries(engineeringElectivesData.semesters)
      .map(([semester, candidates]) => ({ semester, candidates }))
      .sort((a, b) => b.semester.localeCompare(a.semester))
  }, [engineeringElectivesData])

  const filteredEngineeringElectiveSemesters = useMemo(() => {
    const normalizedQuery = scienceElectiveSearchQuery.trim().toLowerCase()
    if (!normalizedQuery) return engineeringElectiveSemesters

    return engineeringElectiveSemesters
      .map(({ semester, candidates }) => {
        const filteredCandidates = candidates.filter(candidate => {
          const code = candidate.code.toLowerCase()
          const name = candidate.name.toLowerCase()
          return code.includes(normalizedQuery) || name.includes(normalizedQuery)
        })

        return {
          semester,
          candidates: filteredCandidates,
        }
      })
      .filter(group => group.candidates.length > 0)
  }, [engineeringElectiveSemesters, scienceElectiveSearchQuery])

  const selectedCourseHomologationCandidates = useMemo(() => {
    if (!isOldCurriculum || !selectedCourse) return [] as Array<{ code: string; name: string; credits: number }>

    const mappedNewCodes = homologationsData?.oldToNew?.[selectedCourse.code] ?? []
    return mappedNewCodes.map(newCourseCode => {
      const fromReference = newCurriculumCourses.find(c => c.code === newCourseCode)
      return {
        code: newCourseCode,
        name: fromReference?.name ?? homologationsData?.newCourseNames?.[newCourseCode] ?? newCourseCode,
        credits: fromReference?.credits ?? 3,
      }
    })
  }, [isOldCurriculum, selectedCourse, homologationsData, newCurriculumCourses])

  const handleDetailHomologationToggle = useCallback((newCourseCode: string) => {
    if (!isOldCurriculum || !selectedCourse) return

    const currentlyMappedOld = homologations.get(newCourseCode)
    const newCompleted = new Set(completedCourses)

    if (currentlyMappedOld === selectedCourse.code) {
      resolveUnifiedCompletionCodes(newCourseCode).forEach(code => newCompleted.delete(code))

      removeHomologation(newCourseCode, storageKey)
      removeHomologation(newCourseCode, otherVersionKey)

      const thisVersionHomologs = getHomologations(storageKey)
      const otherVersionHomologs = getHomologations(otherVersionKey)
      const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
      setHomologations(mergedHomologs)

      const isOldStillLinked = Array.from(mergedHomologs.values()).includes(selectedCourse.code)
      if (!isOldStillLinked) {
        newCompleted.delete(selectedCourse.code)
      }

      saveCompletedCourses(newCompleted, storageKey)
      setCompletedCourses(newCompleted)
      return
    }

    resolveUnifiedCompletionCodes(newCourseCode).forEach(code => newCompleted.add(code))
    resolveUnifiedCompletionCodes(selectedCourse.code).forEach(code => newCompleted.add(code))
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)

    addHomologation(newCourseCode, selectedCourse.code, storageKey)
    addHomologation(newCourseCode, selectedCourse.code, otherVersionKey)

    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    setHomologations(mergedHomologs)
  }, [isOldCurriculum, selectedCourse, homologations, completedCourses, storageKey, otherVersionKey, resolveUnifiedCompletionCodes])

  const handleScienceElectiveSelectionToggle = useCallback((sourceCourseCode: string) => {
    if (!selectedCourse) return
    if (!isScientificElectiveCode(selectedCourse.code)) return

    const currentSource = homologations.get(selectedCourse.code)
    const newCompleted = new Set(completedCourses)

    if (currentSource === sourceCourseCode) {
      removeHomologation(selectedCourse.code, storageKey)
      removeHomologation(selectedCourse.code, otherVersionKey)

      const thisVersionHomologs = getHomologations(storageKey)
      const otherVersionHomologs = getHomologations(otherVersionKey)
      const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
      setHomologations(mergedHomologs)

      resolveUnifiedCompletionCodes(selectedCourse.code).forEach(code => newCompleted.delete(code))
      saveCompletedCourses(newCompleted, storageKey)
      setCompletedCourses(newCompleted)
      return
    }

    addHomologation(selectedCourse.code, sourceCourseCode, storageKey)
    addHomologation(selectedCourse.code, sourceCourseCode, otherVersionKey)

    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    setHomologations(mergedHomologs)

    resolveUnifiedCompletionCodes(selectedCourse.code).forEach(code => newCompleted.add(code))
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)
  }, [selectedCourse, isScientificElectiveCode, homologations, completedCourses, storageKey, otherVersionKey, resolveUnifiedCompletionCodes])

  const handleEngineeringElectiveSelectionToggle = useCallback((sourceCourseCode: string) => {
    if (!selectedCourse) return
    if (!isEngineeringElectiveCode(selectedCourse.code)) return

    const currentSource = homologations.get(selectedCourse.code)
    const newCompleted = new Set(completedCourses)

    if (currentSource === sourceCourseCode) {
      removeHomologation(selectedCourse.code, storageKey)
      removeHomologation(selectedCourse.code, otherVersionKey)

      const thisVersionHomologs = getHomologations(storageKey)
      const otherVersionHomologs = getHomologations(otherVersionKey)
      const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
      setHomologations(mergedHomologs)

      resolveUnifiedCompletionCodes(selectedCourse.code).forEach(code => newCompleted.delete(code))
      saveCompletedCourses(newCompleted, storageKey)
      setCompletedCourses(newCompleted)
      return
    }

    addHomologation(selectedCourse.code, sourceCourseCode, storageKey)
    addHomologation(selectedCourse.code, sourceCourseCode, otherVersionKey)

    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    setHomologations(mergedHomologs)

    resolveUnifiedCompletionCodes(selectedCourse.code).forEach(code => newCompleted.add(code))
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)
  }, [selectedCourse, isEngineeringElectiveCode, homologations, completedCourses, storageKey, otherVersionKey, resolveUnifiedCompletionCodes])

  const selectedPrereqSet = useMemo(
    () => (infoPanelCollapsed ? new Set<string>() : new Set(selectedCourse?.prereq ?? [])),
    [selectedCourse, infoPanelCollapsed]
  )
  const selectedCoreqSet = useMemo(
    () => (infoPanelCollapsed ? new Set<string>() : new Set(selectedCourse?.coreq ?? [])),
    [selectedCourse, infoPanelCollapsed]
  )

  const selectedCanToggle = Boolean(selectedCourse && (selectedCourseStatus !== 'locked' || selectedCourse.isHomologable))

  const getCourseAreas = useCallback((course?: Course | null): string[] => {
    if (!course) return []

    if (Array.isArray(course.category) && course.category.length > 0) {
      return course.category
    }

    if (typeof course.category === 'string' && course.category.trim().length > 0) {
      return [course.category]
    }

    return []
  }, [])

  const selectedCourseAreas = useMemo(() => getCourseAreas(selectedCourse), [getCourseAreas, selectedCourse])

  const getCourseAccent = useCallback((code: string) => {
    const course = indexes.courseMap.get(code) ?? newCurriculumCourses.find(item => item.code === code)
    const areaCandidates = [
      ...getCourseAreas(course),
      course?.category,
      course?.cbuArea,
    ].filter((value): value is string => typeof value === 'string' && value.trim().length > 0)

    for (const area of areaCandidates) {
      const k = resolveAreaAccentKey(area)
      const areaAccent = (areaSource as any)[k] ?? AREA_ACCENTS[k as keyof typeof AREA_ACCENTS]
      if (areaAccent) {
        return areaAccent
      }
    }

    // Fallback: conserva comportamiento estable cuando un área no existe en la leyenda.
    let hash = 0
    for (let i = 0; i < code.length; i += 1) {
      hash = (hash * 31 + code.charCodeAt(i)) % 360
    }
    const hue = (hash + 360) % 360
    return {
      border: `hsl(${hue}, 75%, 48%)`,
      bg: `hsl(${hue}, 85%, 90%)`,
      text: `hsl(${hue}, 70%, 30%)`,
    }
  }, [getCourseAreas, indexes.courseMap, newCurriculumCourses])

  const resolveCourseDisplayNameByCode = useCallback((code?: string) => {
    if (!code) return undefined

    const fromCurrent = indexes.courseMap.get(code)?.name
    if (fromCurrent) return fromCurrent

    const fromReference = newCurriculumCourses.find(course => course.code === code)?.name
    if (fromReference) return fromReference

    const fromHomologations = homologationsData?.newCourseNames?.[code] ?? homologationsData?.oldCourseNames?.[code]
    return fromHomologations ?? code
  }, [indexes.courseMap, newCurriculumCourses, homologationsData])

  if (!mounted) {
    return (
      <div className="flex h-[600px] items-center justify-center rounded-lg border border-gray-300 bg-white">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  const dashboardColumnsClass = infoPanelCollapsed
    ? 'lg:grid-cols-[minmax(0,1fr)]'
    : 'lg:grid-cols-[minmax(0,1fr)_400px]'

  return (
    <div className={`min-h-[100svh] p-2 sm:p-3 overflow-x-hidden overflow-y-auto ${theme === 'dark' ? 'bg-slate-950' : 'bg-slate-100'}`}>
      <div className={`grid min-h-[calc(100svh-1rem)] grid-cols-1 gap-3 sm:min-h-[calc(100svh-1.5rem)] ${dashboardColumnsClass}`}>
        <section className={`rounded-2xl border p-3 sm:p-4 min-h-0 flex flex-col ${theme === 'dark' ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white/95'}`}>
          <div className="mb-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  onClick={onBack}
                  className="inline-flex items-center rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  title="Cambiar pensum"
                >
                  ← Volver
                </button>
              )}
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${theme === 'dark' ? 'bg-sky-950/50 text-sky-200' : 'bg-sky-100 text-sky-800'}`}>
                {reformStatusLabel}
              </span>
            </div>

            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
              <div className={`rounded-xl border p-3 ${theme === 'dark' ? 'border-slate-800 bg-slate-950/55' : 'border-slate-200 bg-slate-50/90'}`}>
                <div className="mb-2 flex items-end justify-between gap-3">
                  <div>
                    <p className={`text-[11px] uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Planificador de pensum</p>
                    <h2 className="text-base font-bold">Gestión Académica</h2>
                    <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Vista {curriculumConfig?.viewId ?? 'principal'}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleAddSemester}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${theme === 'dark' ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200 hover:bg-emerald-900/30' : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'}`}
                  >
                    + Añadir semestre
                  </button>
                  <button
                    onClick={handleFormat}
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    Formatear
                  </button>
                  <button
                    onClick={resetLayout}
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    ↻ Restablecer orden
                  </button>
                  <button
                    onClick={() => setIsDragEnabled(prev => !prev)}
                    title={isDragEnabled ? "Desactivar movimiento de materias" : "Activar movimiento de materias"}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${isDragEnabled ? (theme === 'dark' ? 'bg-emerald-950/50 text-emerald-100 border border-emerald-700/60' : 'bg-emerald-100 text-emerald-900 border border-emerald-300') : (theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}`}
                  >
                    {isDragEnabled ? 'Movimientos activos' : 'Movimientos inactivos'}
                  </button>
                  <button
                    onClick={undoLastMove}
                    disabled={!canUndo}
                    title="Deshacer último movimiento"
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${canUndo ? (theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200') : (theme === 'dark' ? 'bg-slate-800/40 text-slate-500 cursor-not-allowed' : 'bg-slate-50 text-slate-300 cursor-not-allowed')}`}
                  >
                    ↶ Deshacer
                  </button>
                  <button
                    onClick={() => setShowHistoryPanel(prev => !prev)}
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                    title="Mostrar historial de cambios"
                  >
                    ☰ Historial
                  </button>
                  {isAreaApplicable && (
                    <button
                      onClick={() => setShowAreasPanel(prev => !prev)}
                      className={`rounded-lg px-3 py-1.5 text-sm transition ${showAreasPanel ? (theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200') : 'opacity-80'}`}
                      title={showAreasPanel ? 'Ocultar panel de Áreas' : 'Mostrar panel de Áreas'}
                    >
                      ⚑ Áreas
                    </button>
                  )}
                  {(
                    curriculumConfig?.creditCapPolicy.kind === 'normative' ||
                    curriculumConfig?.creditCapPolicy.kind === 'none'
                  ) && (
                    <button
                      onClick={
                        curriculumConfig?.creditCapPolicy.kind === 'normative'
                          ? handleToggleExtraCreditApproval
                          : handleToggleNonReformedHighLoadApproval
                      }
                      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${theme === 'dark'
                        ? (
                          (curriculumConfig?.creditCapPolicy.kind === 'normative' ? extraCreditApproved : nonReformedHighLoadApproved)
                            ? 'border-amber-700/70 bg-amber-950/40 text-amber-200 hover:bg-amber-900/45'
                            : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        )
                        : (
                          (curriculumConfig?.creditCapPolicy.kind === 'normative' ? extraCreditApproved : nonReformedHighLoadApproved)
                            ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        )}`}
                      title={
                        curriculumConfig?.creditCapPolicy.kind === 'normative'
                          ? 'Extracreditación manual (semestres 3+): este toggle no calcula promedio automáticamente'
                          : 'Extracreditado: habilitar manualmente condición para subir tope de 20 a 25 (promedio no se valida automáticamente)'
                      }
                    >
                      {curriculumConfig?.creditCapPolicy.kind === 'normative'
                        ? (extraCreditApproved ? 'Extracreditado: 21' : 'No extracreditado: 18')
                        : (nonReformedHighLoadApproved ? 'Extracreditado: 25' : 'No extracreditado: 20')}
                    </button>
                  )}
                  {HelpPanelComponent && (
                    <button
                      onClick={() => setShowHelpPanel(true)}
                      className={`rounded-lg px-3 py-1.5 text-sm transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                    >
                      Ayuda
                    </button>
                  )}
                  <button
                    onClick={() => setShowElectivasInfo(true)}
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    Dudas
                  </button>
                  <button
                    onClick={handleClearAll}
                    className="danger-soft rounded-lg px-3 py-1.5 text-sm font-semibold transition"
                  >
                    ∅ Limpiar todos
                  </button>
                </div>
                {/* Áreas: filtros rápidos */}
                {showAreasPanel && (
                  <div className="mt-2 rounded-md border p-2">
                  <div className="flex items-center justify-between mb-1">
                    <strong className={`text-sm ${theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}`}>Áreas</strong>
                    <div className="flex items-center gap-2">
                      <button onClick={selectAllAreas} className="text-xs text-sky-600">Todo</button>
                      <button onClick={clearAllAreas} className="text-xs text-rose-600">Ninguno</button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {areaKeys.map(a => {
                      const key = resolveAreaAccentKey(a)
                      const active = selectedAreas.has(key)
                      const areaAccentObj = (areaSource as any)[key] as CourseAccent | undefined ?? AREA_ACCENTS[key as keyof typeof AREA_ACCENTS]
                      const borderColor = areaAccentObj?.border ?? '#94a3b8'
                      // En modo claro usamos el bg definido; en modo oscuro generamos una versión semitransparente del border para mejor contraste
                      const bgColor = theme === 'dark'
                        ? hexToRgba(borderColor, 0.10)
                        : (areaAccentObj?.bg ?? 'rgba(0,0,0,0.03)')
                      // Texto: preferir el text del acento si existe, sino usar tonos adecuados por tema
                      const accentText = areaAccentObj?.text
                      const lightText = '#e6edf3'
                      const inactiveDarkText = 'rgba(230,237,243,0.75)'
                      const effectiveTextColor = active
                        ? (theme === 'dark' ? lightText : (accentText ?? '#0f1724'))
                        : (theme === 'dark' ? inactiveDarkText : undefined)

                      return (
                        <button
                          key={a}
                          onClick={() => toggleArea(a)}
                          className={`text-xs px-2 py-1 rounded-full border ${active ? 'font-semibold' : 'opacity-70'}`}
                          style={{ borderColor: active ? borderColor : undefined, background: active ? bgColor : undefined, color: effectiveTextColor }}
                        >
                          <span className="inline-block w-2 h-2 mr-2 rounded-full" style={{ background: borderColor }} />
                          {a}
                        </button>
                      )
                    })}
                  </div>
                  </div>
                )}
                {showHistoryPanel && (
                  <div className={`mt-2 rounded-md border p-3 ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <strong className={`text-sm ${theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}`}>Historial de cambios</strong>
                      <div className="flex items-center gap-2">
                        <button onClick={() => { clearHistory(); setShowHistoryPanel(false) }} className="text-xs text-rose-600">Limpiar historial</button>
                        <button onClick={() => setShowHistoryPanel(false)} className="text-xs text-slate-500">Cerrar</button>
                      </div>
                    </div>
                    <div className="max-h-48 overflow-auto text-xs space-y-2">
                      {historyActions && historyActions.length > 0 ? (
                        [...historyActions].reverse().map((rec, idx) => (
                          <div key={rec.timestamp + '-' + idx} className="rounded p-2" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}>
                            <div className="text-[11px] font-semibold">{new Date(rec.timestamp).toLocaleString()}</div>
                            <div className="text-[12px] mt-1">
                              {rec.moves.map(m => {
                                const name = resolveCourseDisplayNameByCode(m.code) ?? m.code
                                const fromLabel = displayLabelBySemester.get(m.from) ?? `Sem ${m.from}`
                                const toLabel = displayLabelBySemester.get(m.to) ?? `Sem ${m.to}`
                                return `${m.code} — ${name}: ${fromLabel} → ${toLabel}`
                              }).join(' · ')}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-500">Sin cambios recientes</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className={`w-full rounded-xl border px-3 py-2.5 ${theme === 'dark' ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
                <div className="mb-2 flex items-end justify-between">
                  <p className="text-2xl font-extrabold leading-none text-amber-500">{progressPercent}%</p>
                  <div className="text-right">
                    <p className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>{completedCredits} de {totalCredits} créditos</p>
                    <p className={`text-[11px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>De {progressCareerLabel}</p>
                  </div>
                </div>
                <div className={`h-2 rounded-full ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'}`}>
                  <div className="h-2 rounded-full bg-amber-400 transition-all" style={{ width: `${progressPercent}%` }} />
                </div>
              </div>
            </div>
          </div>

          <main className="flex-1 min-h-0 overflow-auto">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <div className="flex min-w-max snap-x snap-mandatory touch-pan-x items-start gap-2.5 px-1 pb-2 sm:gap-3">
                {semesterOrder.map(semester => {
                  const semesterCoursesAll = laidOutCoursesBySemester[semester] ?? []
                  const semesterCourses = semesterCoursesAll.filter(c => {
                    if (!isAreaApplicable) return true
                    const areas = getCourseAreas(c).map(a => resolveAreaAccentKey(a))
                    if (!areas || areas.length === 0) return true
                    return areas.some(k => selectedAreas.has(k))
                  })
                  const courseCodes = semesterCourses.map(course => course.code)
                  const isComplete = semesterCourses.every(course => completedCourses.has(course.code))
                  const isCustom = !baseSemesters.includes(semester) && customSemesters.includes(semester)
                  const isInter = Array.isArray(intersemestrals) && intersemestrals.includes(semester)

                  return (
                    <div key={semester} className={`${isCustom ? 'w-[84vw] max-w-[320px] sm:w-[280px] sm:max-w-none' : 'w-[78vw] max-w-[300px] sm:w-[220px] sm:max-w-none'} snap-start flex-shrink-0`}>
                      <SemesterColumn
                        semester={semester}
                        credits={semesterCredits.get(semester) ?? 0}
                        totalCredits={semesterTotalCredits.get(semester) ?? 0}
                        courseCodes={courseCodes}
                        hasCourses={semesterCourses.length > 0}
                        isCustom={isCustom}
                        onRemoveSemester={handleRemoveSemester}
                        isIntersemestral={isInter}
                        onToggleIntersemestral={toggleIntersemestral}
                        label={displayLabelBySemester.get(semester)}
                        onMarkSemesterComplete={handleMarkSemesterComplete}
                        isComplete={isComplete}
                        onMoveLeft={isCustom ? moveEmptySemesterLeft : undefined}
                        onMoveRight={isCustom ? moveEmptySemesterRight : undefined}
                      >
                        {(() => {
                          const renderCourseNode = (
                            course: Course,
                            compact = false,
                            pairPrimaryCode?: string,
                            pairPeer?: Course,
                            unifiedGroupCodes?: string[],
                            compactVariant: 'default' | 'slightly-larger' = 'default'
                          ) => {
                            const status = courseStatuses.get(course.code) ?? 'locked'
                            const choice = resolveChoiceForCourse(course)
                            const pairChoice = pairPeer ? resolveChoiceForCourse(pairPeer) : undefined
                            const effectiveChoice = choice?.countAs !== 'regular'
                              ? choice
                              : (pairChoice?.countAs !== 'regular' ? pairChoice : choice ?? pairChoice)
                            const specialCount = effectiveChoice && effectiveChoice.countAs !== 'regular' ? effectiveChoice.countAs : null

                            const replacedByCode = replacedByMap.get(course.code)
                            const pairReplacedByCode = pairPeer ? replacedByMap.get(pairPeer.code) : undefined
                            const replacedBy = resolveCourseDisplayNameByCode(replacedByCode ?? pairReplacedByCode)
                            const dependencyKind = selectedPrereqSet.has(course.code)
                              ? 'prereq'
                              : (selectedCoreqSet.has(course.code) ? 'coreq' : null)
                            const dependencyAccent = dependencyKind ? getCourseAccent(course.code).border : undefined
                            const hasArea = getCourseAreas(course).length > 0
                            const areaAccent = hasArea ? getCourseAccent(course.code).border : undefined
                            const creditDisplay = isPairableProfessionalElective(course) ? '2' : undefined
                            let homologatedBy: string | undefined
                            let scienceHomologatedBy: string | undefined
                            let engineeringHomologatedBy: string | undefined
                            let pairHomologatedBy: string | undefined
                            let pairScienceHomologatedBy: string | undefined
                            let pairEngineeringHomologatedBy: string | undefined

                            if (isOldCurriculum && completedCourses.has(course.code)) {
                              const newCourseCode = inverseHomologations.get(course.code)
                              if (newCourseCode) homologatedBy = resolveCourseDisplayNameByCode(newCourseCode)
                            }

                            if (pairPeer && isOldCurriculum && completedCourses.has(pairPeer.code)) {
                              const pairNewCourseCode = inverseHomologations.get(pairPeer.code)
                              if (pairNewCourseCode) pairHomologatedBy = resolveCourseDisplayNameByCode(pairNewCourseCode)
                            }

                            if (isScientificElectiveCode(course.code)) {
                              const selectedScienceCode = homologations.get(course.code)
                              if (selectedScienceCode) {
                                const scienceName = scienceElectiveNameByCode.get(selectedScienceCode)
                                scienceHomologatedBy = scienceName ?? selectedScienceCode
                              }
                            } else if (isEngineeringElectiveCode(course.code)) {
                              const selectedEngineeringCode = homologations.get(course.code)
                              if (selectedEngineeringCode) {
                                const engineeringName = engineeringElectiveNameByCode.get(selectedEngineeringCode)
                                engineeringHomologatedBy = engineeringName ?? selectedEngineeringCode
                              }
                            }

                            if (pairPeer) {
                              if (isScientificElectiveCode(pairPeer.code)) {
                                const pairSelectedScienceCode = homologations.get(pairPeer.code)
                                if (pairSelectedScienceCode) {
                                  const pairScienceName = scienceElectiveNameByCode.get(pairSelectedScienceCode)
                                  pairScienceHomologatedBy = pairScienceName ?? pairSelectedScienceCode
                                }
                              } else if (isEngineeringElectiveCode(pairPeer.code)) {
                                const pairSelectedEngineeringCode = homologations.get(pairPeer.code)
                                if (pairSelectedEngineeringCode) {
                                  const pairEngineeringName = engineeringElectiveNameByCode.get(pairSelectedEngineeringCode)
                                  pairEngineeringHomologatedBy = pairEngineeringName ?? pairSelectedEngineeringCode
                                }
                              }
                            }

                            const unifiedHomologatedBy = homologatedBy ?? pairHomologatedBy
                            const unifiedScienceHomologatedBy = scienceHomologatedBy ?? engineeringHomologatedBy ?? pairScienceHomologatedBy ?? pairEngineeringHomologatedBy
                            const hasUnifiedGroup = Array.isArray(unifiedGroupCodes) && unifiedGroupCodes.length > 1
                            const hideInlineMetaBadges = Boolean((pairPrimaryCode && pairPeer) || hasUnifiedGroup)

                            const isPairSelected = hasUnifiedGroup
                              ? unifiedGroupCodes.includes(selectedCourseCode ?? '')
                              : pairPrimaryCode
                                ? (selectedCourseCode === pairPrimaryCode || selectedCourseCode === course.code || (pairPeer ? selectedCourseCode === pairPeer.code : false))
                                : (selectedCourseCode === course.code)

                            const isPairDetailVisible = hasUnifiedGroup
                              ? isPairSelected && !infoPanelCollapsed
                              : pairPrimaryCode
                                ? isPairSelected && !infoPanelCollapsed
                                : (!infoPanelCollapsed && selectedCourseCode === course.code)

                            const selectTargetCode = hasUnifiedGroup
                              ? (selectedCourseCode && unifiedGroupCodes.includes(selectedCourseCode) ? selectedCourseCode : unifiedGroupCodes[0])
                              : (pairPrimaryCode ?? course.code)

                            return (
                              <CourseNode
                                key={course.code}
                                course={course}
                                status={status}
                                specialCount={specialCount}
                                creditDisplay={creditDisplay}
                                compact={compact}
                                compactVariant={compactVariant}
                                replacedBy={hideInlineMetaBadges ? undefined : replacedBy}
                                homologatedBy={hideInlineMetaBadges ? undefined : unifiedHomologatedBy}
                                scienceHomologatedBy={hideInlineMetaBadges ? undefined : unifiedScienceHomologatedBy}
                                curriculumConfig={curriculumConfig}
                                draggable={isDragEnabled && isDraggable(course)}
                                isSelected={isPairSelected}
                                  detailVisible={isPairDetailVisible}
                                  infoPanelOpen={!infoPanelCollapsed}
                                dependencyKind={dependencyKind}
                                dependencyAccent={dependencyAccent}
                                areaAccent={areaAccent}
                                theme={theme}
                                onClick={() => {
                                  if (hasUnifiedGroup) {
                                    handleUnifiedGroupToggle(unifiedGroupCodes)
                                    setSelectedCourseCode(selectTargetCode)
                                    setInfoPanelCollapsed(true)
                                    return
                                  }
                                  if (pairPrimaryCode) {
                                    const pairCodes = pairPeer?.code
                                      ? [course.code, pairPeer.code]
                                      : [pairPrimaryCode, course.code]
                                    handleUnifiedGroupToggle(pairCodes)
                                    setSelectedCourseCode(selectTargetCode)
                                    setInfoPanelCollapsed(true)
                                    return
                                  }
                                  setSelectedCourseCode(selectTargetCode)
                                  handleCourseCardClick(course)
                                }}
                                onDetailClick={() => {
                                  const isSameCourse = selectedCourseCode === selectTargetCode
                                  setSelectedCourseCode(selectTargetCode)
                                  setInfoPanelCollapsed(isSameCourse ? !infoPanelCollapsed : false)
                                }}
                              />
                            )
                          }

                          const rendered: ReactNode[] = []
                          for (let index = 0; index < semesterCourses.length; index += 1) {
                            const current = semesterCourses[index]
                            const next = semesterCourses[index + 1]

                            if (isGroupableCLE(current)) {
                              const cleGroup: Course[] = [current]
                              let cursor = index + 1
                              while (cursor < semesterCourses.length && cleGroup.length < 4 && isGroupableCLE(semesterCourses[cursor])) {
                                cleGroup.push(semesterCourses[cursor])
                                cursor += 1
                              }

                              if (cleGroup.length > 1) {
                                const cleGroupCodes = cleGroup.map(course => course.code)
                                const isGroupSelected = cleGroupCodes.includes(selectedCourseCode ?? '')
                                const detailTargetCode = isGroupSelected && selectedCourseCode
                                  ? selectedCourseCode
                                  : cleGroupCodes[0]

                                rendered.push(
                                  <div
                                    key={`cle-group-${cleGroupCodes.join('-')}`}
                                    className={`rounded-lg border border-dashed px-1 py-1 ${theme === 'dark' ? 'border-amber-600/80 bg-amber-950/30' : 'border-amber-500 bg-amber-100/70'}`}
                                    onClick={(event) => {
                                      if (event.target !== event.currentTarget) return
                                      handleUnifiedGroupToggle(cleGroupCodes)
                                      setSelectedCourseCode(detailTargetCode)
                                      setInfoPanelCollapsed(true)
                                    }}
                                  >
                                    <div className="space-y-0.5">
                                      {cleGroup.map(groupCourse => renderCourseNode(groupCourse, true, undefined, undefined, cleGroupCodes))}
                                    </div>
                                    <div className="mt-1 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={(event) => {
                                          event.stopPropagation()
                                          setSelectedCourseCode(detailTargetCode)
                                          setInfoPanelCollapsed(isGroupSelected ? !infoPanelCollapsed : false)
                                        }}
                                        className="rounded-md border px-1.5 py-0.5 text-[8.5px] font-semibold leading-tight shadow-sm"
                                        style={{
                                          borderColor: isGroupSelected && !infoPanelCollapsed ? 'rgba(14, 165, 233, 0.95)' : 'rgba(148, 163, 184, 0.9)',
                                          background: isGroupSelected && !infoPanelCollapsed ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.95) 0%, rgba(2, 132, 199, 0.95) 100%)' : 'rgba(226, 232, 240, 0.92)',
                                          color: isGroupSelected && !infoPanelCollapsed ? 'rgb(248, 250, 252)' : 'rgb(15, 23, 42)',
                                        }}
                                        title={isGroupSelected && !infoPanelCollapsed ? 'Ocultar detalle de CLE agrupadas' : 'Ver detalle de CLE agrupadas'}
                                      >
                                        {isGroupSelected && !infoPanelCollapsed ? 'Ocultar' : 'Detalle'}
                                      </button>
                                    </div>
                                  </div>
                                )

                                index += cleGroup.length - 1
                                continue
                              }
                            }

                            if (next && isPairableProfessionalElective(current) && isPairableProfessionalElective(next)) {
                              const isPairSelected = selectedCourseCode === current.code || selectedCourseCode === next.code
                              const detailTargetCode = selectedCourseCode === next.code ? next.code : current.code
                              const pairReplacedByCode = replacedByMap.get(current.code) ?? replacedByMap.get(next.code)
                              const pairReplacedBy = resolveCourseDisplayNameByCode(pairReplacedByCode)
                              const pairTotalCredits = (current.credits ?? 0) + (next.credits ?? 0)
                              const pairCountedCredits = 3
                              rendered.push(
                                <div
                                  key={`ep-pair-${current.code}-${next.code}`}
                                  className={`rounded-lg border border-dashed px-1 py-1 ${theme === 'dark' ? 'border-rose-600/80 bg-rose-950/25' : 'border-rose-400 bg-rose-50/70'}`}
                                  onClick={(event) => {
                                    if (event.target !== event.currentTarget) return
                                    handleUnifiedGroupToggle([current.code, next.code])
                                    setSelectedCourseCode(detailTargetCode)
                                    setInfoPanelCollapsed(true)
                                  }}
                                >
                                  <div className="space-y-0.5">
                                    {renderCourseNode(current, true, current.code, next, undefined, 'slightly-larger')}
                                    {renderCourseNode(next, true, current.code, current, undefined, 'slightly-larger')}
                                  </div>
                                  {pairReplacedBy && (
                                    <div className="mt-1 flex justify-center">
                                      <span
                                        className="inline-flex min-h-[22px] w-[116px] max-w-[116px] items-center justify-center rounded-sm bg-orange-600 px-1 py-0.5 text-center text-[9px] font-bold leading-[1] text-white shadow-sm whitespace-normal break-words"
                                        title={`Reemplazado por ${pairReplacedBy}`}
                                      >
                                        <span>
                                          {pairReplacedBy}
                                          <br />
                                          ({pairCountedCredits}/{pairTotalCredits} cr)
                                        </span>
                                      </span>
                                    </div>
                                  )}
                                  <div className="mt-1 flex justify-end">
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation()
                                        setSelectedCourseCode(detailTargetCode)
                                        setInfoPanelCollapsed(isPairSelected ? !infoPanelCollapsed : false)
                                      }}
                                      className="rounded-md border px-1.5 py-0.5 text-[8.5px] font-semibold leading-tight shadow-sm"
                                      style={{
                                        borderColor: isPairSelected && !infoPanelCollapsed ? 'rgba(14, 165, 233, 0.95)' : 'rgba(148, 163, 184, 0.9)',
                                        background: isPairSelected && !infoPanelCollapsed ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.95) 0%, rgba(2, 132, 199, 0.95) 100%)' : 'rgba(226, 232, 240, 0.92)',
                                        color: isPairSelected && !infoPanelCollapsed ? 'rgb(248, 250, 252)' : 'rgb(15, 23, 42)',
                                      }}
                                      title={isPairSelected && !infoPanelCollapsed ? 'Ocultar detalle de electivas profesionales' : 'Ver detalle de electivas profesionales'}
                                    >
                                      {isPairSelected && !infoPanelCollapsed ? 'Ocultar' : 'Detalle'}
                                    </button>
                                  </div>
                                </div>
                              )
                              index += 1
                              continue
                            }

                            rendered.push(renderCourseNode(current))
                          }

                          return rendered
                        })()}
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
                  const choice = resolveChoiceForCourse(course)
                  const specialCount = choice && choice.countAs !== 'regular' ? choice.countAs : null
                  const creditDisplay = isPairableProfessionalElective(course) ? '2' : undefined
                  const replacedByCode = replacedByMap.get(activeDragId)
                  const replacedBy = resolveCourseDisplayNameByCode(replacedByCode)
                  let homologatedBy: string | undefined
                  let scienceHomologatedBy: string | undefined
                  let engineeringHomologatedBy: string | undefined

                  if (isOldCurriculum && completedCourses.has(activeDragId)) {
                    const newCourseCode = inverseHomologations.get(activeDragId)
                    if (newCourseCode) homologatedBy = resolveCourseDisplayNameByCode(newCourseCode)
                  }

                  if (isScientificElectiveCode(activeDragId)) {
                    const selectedScienceCode = homologations.get(activeDragId)
                    if (selectedScienceCode) {
                      const scienceName = scienceElectiveNameByCode.get(selectedScienceCode)
                      scienceHomologatedBy = scienceName ?? selectedScienceCode
                    }
                  } else if (isEngineeringElectiveCode(activeDragId)) {
                    const selectedEngineeringCode = homologations.get(activeDragId)
                    if (selectedEngineeringCode) {
                      const engineeringName = engineeringElectiveNameByCode.get(selectedEngineeringCode)
                      engineeringHomologatedBy = engineeringName ?? selectedEngineeringCode
                    }
                  }

                  return (
                    <div style={{ cursor: 'grabbing', transform: 'scale(1.05)', opacity: 0.9 }}>
                      <CourseNode
                        course={course}
                        status={status}
                        specialCount={specialCount}
                        creditDisplay={creditDisplay}
                        replacedBy={replacedBy}
                        homologatedBy={homologatedBy}
                        scienceHomologatedBy={scienceHomologatedBy ?? engineeringHomologatedBy}
                        curriculumConfig={curriculumConfig}
                        draggable={false}
                        isOverlay
                        theme={theme}
                        areaAccent={getCourseAreas(course).length > 0 ? getCourseAccent(course.code).border : undefined}
                        infoPanelOpen={!infoPanelCollapsed}
                        onClick={() => {}}
                        onDetailClick={() => {}}
                      />
                    </div>
                  )
                })() : null}
              </DragOverlay>
            </DndContext>
          </main>

          {selectedCourse && !infoPanelCollapsed && (
            <div className={`mt-3 rounded-xl border p-3 lg:hidden ${theme === 'dark' ? 'border-slate-800 bg-slate-950/70 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-[11px] uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Detalle de materia</p>
                  <h3 className="truncate text-sm font-bold leading-tight sm:text-base">{selectedCourse.name}</h3>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className={`rounded px-2 py-1 text-[11px] font-semibold ${selectedCourseStatus === 'completed' ? (theme === 'dark' ? 'bg-emerald-900/40 text-emerald-200' : 'bg-emerald-100 text-emerald-700') : selectedCourseStatus === 'unlocked' ? (theme === 'dark' ? 'bg-sky-900/40 text-sky-200' : 'bg-sky-100 text-sky-700') : (theme === 'dark' ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-600')}`}>
                    {selectedCourseStatus === 'completed' ? 'Completada' : selectedCourseStatus === 'unlocked' ? 'Disponible' : 'Bloqueada'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInfoPanelCollapsed(true)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                  >
                    Cerrar
                  </button>
                </div>
              </div>

              <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
                <span className={`rounded px-2 py-0.5 font-semibold ${theme === 'dark' ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>{selectedCourse.code}</span>
                <span className={`rounded px-2 py-0.5 ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>{selectedCourse.credits} créditos</span>
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
                  <p className={`mb-1 text-[11px] font-semibold uppercase ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Prerrequisitos</p>
                  <p className="line-clamp-3 leading-relaxed">
                    {selectedCourse.prereq?.length
                      ? selectedCourse.prereq.map(code => indexes.courseMap.get(code)?.name ?? code).join(', ')
                      : 'Ninguno'}
                  </p>
                </div>
                <div className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
                  <p className={`mb-1 text-[11px] font-semibold uppercase ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Correquisitos</p>
                  <p className="line-clamp-3 leading-relaxed">
                    {selectedCourse.coreq?.length
                      ? selectedCourse.coreq.map(code => indexes.courseMap.get(code)?.name ?? code).join(', ')
                      : 'Ninguno'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedCanToggle}
                onClick={() => {
                  if (selectedCourse) handleCourseCardClick(selectedCourse)
                }}
                className={`mt-3 w-full rounded-lg px-3 py-2 text-sm font-semibold transition ${selectedCanToggle ? 'bg-indigo-600 text-white hover:bg-indigo-700' : (theme === 'dark' ? 'cursor-not-allowed bg-slate-800 text-slate-300' : 'cursor-not-allowed bg-slate-300 text-black')}`}
              >
                {completedCourses.has(selectedCourse.code) ? 'Marcar como pendiente' : 'Marcar completada'}
              </button>
            </div>
          )}
        </section>

        {!infoPanelCollapsed && (
          <aside data-course-detail-panel="true" className={`hidden rounded-2xl border p-4 lg:flex lg:flex-col ${theme === 'dark' ? 'border-slate-800 bg-slate-900/85 text-slate-100' : 'border-slate-300 bg-white text-slate-900'}`}>
            <div className="space-y-2 border-b pb-3">
              <div className="flex items-start justify-between gap-2">
                <p className={`text-[13px] uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Detalle de materia</p>
                <button
                  type="button"
                  onClick={() => setInfoPanelCollapsed(true)}
                  className={`course-detail-close rounded-md px-2 py-1 text-xs font-semibold transition ${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                  Cerrar
                </button>
              </div>
              <h3 className="text-2xl font-bold leading-tight">{selectedCourse?.name ?? 'Sin materia seleccionada'}</h3>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {selectedCourse && <span className={`rounded px-2 py-1 ${theme === 'dark' ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>{selectedCourse.code}</span>}
                <span className={`rounded px-2 py-1 font-semibold ${selectedCourseStatus === 'completed' ? (theme === 'dark' ? 'bg-emerald-900/40 text-emerald-200' : 'bg-emerald-100 text-emerald-700') : selectedCourseStatus === 'unlocked' ? (theme === 'dark' ? 'bg-sky-900/40 text-sky-200' : 'bg-sky-100 text-sky-700') : (theme === 'dark' ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-600')}`}>
                  {selectedCourseStatus === 'completed' ? 'Completada' : selectedCourseStatus === 'unlocked' ? 'Disponible' : 'Bloqueada'}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className={`mb-1 text-xs uppercase tracking-wide ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Prerrequisitos</p>
                {selectedCourse?.prereq?.length ? (
                  <ul className="space-y-1">
                    {selectedCourse.prereq.map(code => (
                      <li
                        key={code}
                        className={`rounded border border-l-4 px-2 py-1.5 ${theme === 'dark' ? 'border-slate-700 bg-slate-800/90 text-slate-100' : 'border-slate-300 bg-slate-100 text-slate-800'}`}
                        style={{ borderLeftColor: getCourseAccent(code).border }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13px] leading-tight">{indexes.courseMap.get(code)?.name ?? code}</span>
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-semibold uppercase ${theme === 'dark' ? 'border-slate-700' : 'border-slate-300'}`}
                            style={{
                              backgroundColor: getCourseAccent(code).bg,
                              color: getCourseAccent(code).text,
                            }}
                          >
                            {code}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}>Sin prerrequisitos.</p>
                )}
              </div>

              <div>
                <p className={`mb-1 text-xs uppercase tracking-wide ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Correquisitos</p>
                {selectedCourse?.coreq?.length ? (
                  <ul className="space-y-1">
                    {selectedCourse.coreq.map(code => (
                      <li
                        key={code}
                        className={`rounded border border-l-4 px-2 py-1.5 ${theme === 'dark' ? 'border-slate-700 bg-slate-800/90 text-slate-100' : 'border-slate-300 bg-slate-100 text-slate-800'}`}
                        style={{ borderLeftColor: getCourseAccent(code).border }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[12px] leading-tight">{indexes.courseMap.get(code)?.name ?? code}</span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${theme === 'dark' ? 'border-slate-700' : 'border-slate-300'}`}
                            style={{
                              backgroundColor: getCourseAccent(code).bg,
                              color: getCourseAccent(code).text,
                            }}
                          >
                            {code}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}>Sin correquisitos.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}>
                  <p className={`text-[13px] ${theme === 'dark' ? 'text-slate-800' : 'text-slate-500'}`}>Créditos</p>
                  <p className="text-lg font-bold">{selectedCourse?.credits ?? 0}</p>
                </div>
                <div className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}>
                  <p className={`text-[13px] ${theme === 'dark' ? 'text-slate-800' : 'text-slate-500'}`}>Área</p>
                  <p className={theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}>
                  {selectedCourseAreas.length
                    ? ` ${selectedCourseAreas.join(', ')}.`
                    : 'No hay descripción adicional disponible para esta materia.'}
                </p>
                </div>
              </div>

              <div>
                <p className={`mb-1 text-xs uppercase tracking-wide ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Descripción</p>
                <div className={`rounded-lg border p-3 min-h-[88px] ${theme === 'dark' ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-700'}`}>
                  <p className="text-[13px] leading-relaxed">
                    {selectedCourse?.description?.trim().length
                      ? selectedCourse.description
                      : selectedCourseAreas.length
                      ? `Áreas relacionadas: ${selectedCourseAreas.join(', ')}.`
                      : 'No hay descripción adicional disponible para esta materia.'}
                  </p>
                </div>
              </div>

              {selectedCourse && isScientificElectiveCode(selectedCourse.code) && (
                <div>
                  <p className={`mb-2 text-xs uppercase tracking-wide ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Homologación de Electiva en Ciencias
                  </p>
                  <div className="mb-2">
                    <input
                      type="text"
                      value={scienceElectiveSearchQuery}
                      onChange={event => setScienceElectiveSearchQuery(event.target.value)}
                      placeholder="Buscar por código o nombre..."
                      className={`w-full rounded-md border px-2.5 py-1.5 text-xs outline-none transition ${theme === 'dark'
                        ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-400 focus:border-sky-500'
                        : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-sky-500'}`}
                    />
                  </div>
                  {scienceElectiveSemesters.length > 0 ? (
                    <div className={`max-h-[300px] space-y-2 overflow-y-auto rounded-lg pr-1 ${theme === 'dark' ? 'scrollbar-thumb-slate-700 scrollbar-track-slate-900/40' : ''}`}>
                      {filteredScienceElectiveSemesters.map(({ semester, candidates }) => (
                        <details
                          key={semester}
                          open={scienceElectivesSemester === semester || scienceElectiveSearchQuery.trim().length > 0}
                          className={`rounded-lg border ${theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}
                        >
                          <summary className={`cursor-pointer list-none px-3 py-2 text-xs font-semibold uppercase tracking-wide ${theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}`}>
                            Semestre {semester}
                          </summary>
                          <div className="space-y-2 px-2 pb-2">
                            {candidates.map(candidate => {
                              const mappedToCurrent = homologations.get(selectedCourse.code)
                              const mappedByOther = Array.from(homologations.entries()).find(([newCode, sourceCode]) => {
                                return newCode !== selectedCourse.code && isScientificElectiveCode(newCode) && sourceCode === candidate.code
                              })
                              const isMappedToSelected = mappedToCurrent === candidate.code
                              const disabledByOther = Boolean(mappedByOther) && !isMappedToSelected

                              return (
                                <div
                                  key={candidate.code}
                                  className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-900/40' : 'border-slate-200 bg-white'}`}
                                >
                                  <div className="mb-1 flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold leading-tight">{candidate.name}</p>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`rounded px-1.5 py-0.5 text-[10px] ${theme === 'dark' ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'}`}>
                                        {candidate.code}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={`text-[11px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                                      {disabledByOther ? `Ya usada en ${mappedByOther?.[0]}` : ''}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={disabledByOther}
                                      onClick={() => handleScienceElectiveSelectionToggle(candidate.code)}
                                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${isMappedToSelected
                                        ? (theme === 'dark' ? 'bg-indigo-900/40 text-indigo-200 hover:bg-indigo-900/60' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200')
                                        : disabledByOther
                                          ? (theme === 'dark' ? 'cursor-not-allowed bg-slate-700 text-slate-400' : 'cursor-not-allowed bg-slate-200 text-slate-500')
                                          : (theme === 'dark' ? 'bg-blue-700 text-white hover:bg-blue-600' : 'bg-blue-600 text-white hover:bg-blue-700')}`}
                                    >
                                      {isMappedToSelected ? 'Quitar homologación' : 'Homologar con esta'}
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </details>
                      ))}
                      {filteredScienceElectiveSemesters.length === 0 && (
                        <p className={`rounded-md px-2 py-2 text-xs ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                          No se encontraron electivas con ese criterio de búsqueda.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className={theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}>
                      No hay una lista de materias de ciencias configurada por semestre.
                    </p>
                  )}
                </div>
              )}

              {selectedCourse && isEngineeringElectiveCode(selectedCourse.code) && (
                <div>
                  <p className={`mb-2 text-xs uppercase tracking-wide ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Homologación de Electiva de Otra Ingeniería
                  </p>
                  <div className="mb-2">
                    <input
                      type="text"
                      value={scienceElectiveSearchQuery}
                      onChange={event => setScienceElectiveSearchQuery(event.target.value)}
                      placeholder="Buscar por código o nombre..."
                      className={`w-full rounded-md border px-2.5 py-1.5 text-xs outline-none transition ${theme === 'dark'
                        ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-400 focus:border-sky-500'
                        : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-sky-500'}`}
                    />
                  </div>
                  {engineeringElectiveSemesters.length > 0 ? (
                    <div className={`max-h-[300px] space-y-2 overflow-y-auto rounded-lg pr-1 ${theme === 'dark' ? 'scrollbar-thumb-slate-700 scrollbar-track-slate-900/40' : ''}`}>
                      {filteredEngineeringElectiveSemesters.map(({ semester, candidates }) => (
                        <details
                          key={semester}
                          open={engineeringElectivesSemester === semester || scienceElectiveSearchQuery.trim().length > 0}
                          className={`rounded-lg border ${theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}
                        >
                          <summary className={`cursor-pointer list-none px-3 py-2 text-xs font-semibold uppercase tracking-wide ${theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}`}>
                            Semestre {semester}
                          </summary>
                          <div className="space-y-2 px-2 pb-2">
                            {candidates.map(candidate => {
                              const mappedToCurrent = homologations.get(selectedCourse.code)
                              const mappedByOther = Array.from(homologations.entries()).find(([newCode, sourceCode]) => {
                                return newCode !== selectedCourse.code && isEngineeringElectiveCode(newCode) && sourceCode === candidate.code
                              })
                              const isMappedToSelected = mappedToCurrent === candidate.code
                              const disabledByOther = Boolean(mappedByOther) && !isMappedToSelected

                              return (
                                <div
                                  key={candidate.code}
                                  className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-900/40' : 'border-slate-200 bg-white'}`}
                                >
                                  <div className="mb-1 flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold leading-tight">{candidate.name}</p>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`rounded px-1.5 py-0.5 text-[10px] ${theme === 'dark' ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'}`}>
                                        {candidate.code}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={`text-[11px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                                      {disabledByOther ? `Ya usada en ${mappedByOther?.[0]}` : ''}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={disabledByOther}
                                      onClick={() => handleEngineeringElectiveSelectionToggle(candidate.code)}
                                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${isMappedToSelected
                                        ? (theme === 'dark' ? 'bg-indigo-900/40 text-indigo-200 hover:bg-indigo-900/60' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200')
                                        : disabledByOther
                                          ? (theme === 'dark' ? 'cursor-not-allowed bg-slate-700 text-slate-400' : 'cursor-not-allowed bg-slate-200 text-slate-500')
                                          : (theme === 'dark' ? 'bg-blue-700 text-white hover:bg-blue-600' : 'bg-blue-600 text-white hover:bg-blue-700')}`}
                                    >
                                      {isMappedToSelected ? 'Quitar homologación' : 'Homologar con esta'}
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </details>
                      ))}
                      {filteredEngineeringElectiveSemesters.length === 0 && (
                        <p className={`rounded-md px-2 py-2 text-xs ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                          No se encontraron electivas con ese criterio de búsqueda.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className={theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}>
                      No hay una lista de materias de otra ingeniería configurada por semestre.
                    </p>
                  )}
                </div>
              )}

              {isOldCurriculum && selectedCourse && selectedCourseHomologationCandidates.length > 0 && (
                <div>
                  <p className={`mb-2 text-xs uppercase tracking-wide ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Homologación desde plan nuevo
                  </p>
                  <div className="space-y-2">
                    {selectedCourseHomologationCandidates.map(candidate => {
                      const mappedTo = homologations.get(candidate.code)
                      const isMappedToSelected = mappedTo === selectedCourse.code
                      return (
                        <div
                          key={candidate.code}
                          className={`rounded-lg border p-2 ${theme === 'dark' ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold leading-tight">{candidate.name}</p>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] ${theme === 'dark' ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'}`}>
                              {candidate.code}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[11px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>{candidate.credits} créditos</span>
                            <button
                              type="button"
                              onClick={() => handleDetailHomologationToggle(candidate.code)}
                              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${isMappedToSelected
                                ? (theme === 'dark' ? 'bg-indigo-900/40 text-indigo-200 hover:bg-indigo-900/60' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200')
                                : (theme === 'dark' ? 'bg-blue-700 text-white hover:bg-blue-600' : 'bg-blue-600 text-white hover:bg-blue-700')}`}
                            >
                              {isMappedToSelected ? 'Quitar homologación' : 'Homologar con esta'}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedCourse || !selectedCanToggle}
              onClick={() => {
                if (selectedCourse) handleCourseCardClick(selectedCourse)
              }}
              className={`mt-auto rounded-xl px-4 py-3 text-sm font-semibold transition ${selectedCourse && selectedCanToggle ? 'bg-indigo-600 text-white hover:bg-indigo-700' : (theme === 'dark' ? 'bg-slate-800 text-slate-300 cursor-not-allowed' : 'bg-slate-300 text-black cursor-not-allowed')}`}
            >
              {selectedCourse && completedCourses.has(selectedCourse.code) ? 'Marcar como pendiente' : 'Marcar completada'}
            </button>
          </aside>
        )}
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
          reverseHomologationBehavior={curriculumConfig?.reverseHomologationBehavior}
        />
      )}

      {showElectivasInfo && (
        <ElectivasInfoModal
          curriculumConfig={curriculumConfig}
          onClose={() => setShowElectivasInfo(false)}
        />
      )}

      {HelpPanelComponent && (
        <HelpPanelComponent
          ruleset={helpPanelRuleset ?? curriculumConfig?.ruleset}
          isOpen={showHelpPanel}
          onOpenChange={setShowHelpPanel}
          hideFloatingTrigger
        />
      )}
    </div>
  )
}


