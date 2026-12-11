'use client'

import { useMemo, useCallback, useState, useEffect, useRef, type ReactNode } from 'react'
import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  KeyboardSensor,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { Course, Indexes, CurriculumConfig, CurriculumRuleset } from '@/lib/types'
import { calculateCourseStatuses, buildSubgraph, buildIndexes } from '@/lib/graph'
import { getOfficialPrerequisiteExpr } from '@/lib/officialPrerequisites'
import {
  getCompletedCourses,
  toggleCourseCompletion,
  saveCompletedCourses,
  getOptionalChoices,
  saveOptionalChoices,
  OptionalCourseChoice,
  hasExistingProgress,
  getTransitionChoices,
  saveTransitionChoices,
  getManualChecks,
  saveManualChecks,
} from '@/lib/storage'
import { buildManualRequirements, toggleManualCheck, type ManualCheckId, type ManualChecks } from '@/lib/manualRequirements'
import {
  collectCurrentPlanPayload,
  buildShareHash,
  parseSharedPlanFromHash,
  applySharedPlanPayload,
} from '@/lib/planShare'
import OptionalCourseModal from './OptionalCourseModal'
import HomologationModal from './HomologationModal'
import ReverseHomologationModal from './ReverseHomologationModal'
import ElectivasInfoModal from './ElectivasInfoModal'
import { useCourseLayout } from '@/lib/useCourseLayout'
import type { Homologations } from '@/lib/homologations'
import type { ScienceElectivesDataset } from '@/lib/scienceElectives'
import type { EngineeringElectivesDataset } from '@/lib/engineeringElectives'
import {
  canMoveCourseFreelyByConfig,
  countsTowardConfiguredLoadLimit,
  getCounterpartStorageKey,
  getCurriculumTotalCredits,
  findSemesterCompletionBlockers,
  countsForSemesterCompletion,
  isFlexibleCourse,
  resolveSemesterCreditLimits,
  type SemesterCreditWarning,
  resolveCurriculumMaxCreditsPerSemester,
} from '@/lib/curriculumConfig'
import {
  buildInverseHomologationMap,
} from '@/lib/services/homologationService'
import { useHomologationSync } from '@/lib/hooks/useHomologationSync'
import { useCourseMapModals } from '@/lib/hooks/useCourseMapModals'
import { useCourseDragAndDrop } from '@/lib/hooks/useCourseDragAndDrop'
import { useAreaFilter } from '@/lib/hooks/useAreaFilter'
import { CourseDetailMobilePanel, CourseDetailDesktopPanel, type CourseDetailPanelProps } from './course-map/CourseDetailPanel'
import CourseMapToolbar, { type CourseMapToolbarProps } from './course-map/CourseMapToolbar'
import SidePanel, { SidePanelSheet, type SidePanelTab } from './course-map/SidePanel'
import ProgressPanel from './course-map/ProgressPanel'
import HistoryPanel from './course-map/HistoryPanel'
import MoveNoticeToast, { type MoveNotice } from './course-map/MoveNoticeToast'
import { summarizeGeneralEducation } from './course-map/GeneralEducationChecklist'
import { getCareerViews } from '@/lib/catalog'
import {
  buildReplacedByMap,
  filterAvailableCLEs,
  filterAvailableElectivas,
  filterAvailableCientificas,
  calculateSemesterCreditsByRules,
  calculateCompletedCreditsByRules,
  resolveCountedCompletedCourses,
  replacementCredits,
  isProfessionalElectiveCourse,
} from '@/lib/services/optionalCoursesService'
import {
  computeGeneralEducationProgress,
  getGeneralEducationComplianceOptions,
} from '@/lib/generaleducationrequirements'
import { getElectivesInfoContent } from '@/lib/electivesInfoRegistry'
import {
  applyReformTransitionLayer,
  createEmptyTransitionChoices,
  describeTransitionSteps,
  evaluateReformTransition,
  findColombiaCommonCode,
  isCommunicationToggleBlocked,
  isTransitionApplicable,
  resolveTransitionRole,
  TRANSITION_VIRTUAL_CODES,
  withTransitionCandidates,
  type TransitionChoices,
} from '@/lib/generalEducationTransition'
import TransitionCaseModal from '@/components/course-map/TransitionCaseModal'
import TransitionCourseControls, { TransitionCbuTypeModal } from '@/components/course-map/TransitionCourseControls'
import { defaultTour } from '@/lib/tours/defaultTour'
import { mobileTour } from '@/lib/tours/mobileTour'
import { useGuidedTour } from '@/lib/hooks/useGuidedTour'
import {
  resolveScienceElectivesSemester,
} from '@/lib/scienceElectives'
import {
  resolveEngineeringElectivesSemester,
} from '@/lib/engineeringElectives'

import type { CourseAccent } from '@/lib/courseAccents'
import { AREA_ACCENTS, resolveAreaAccentKey } from '@/lib/courseAccents'
import { computeAreaProgress } from '@/lib/areaProgress'
import { getEquivalentCodes } from '@/lib/courseEquivalences'
import SemesterColumn from './SemesterColumn'
import SemesterColumnsGrid from './course-map/SemesterColumnsGrid'
import MobileSemesterList from './course-map/MobileSemesterList'
import MoveCourseSheet from './course-map/MoveCourseSheet'
import PlanPrintView from './course-map/PlanPrintView'
import { useCourseNodeRenderer } from '@/lib/hooks/useCourseNodeRenderer'
import { useCourseReveal } from '@/lib/hooks/useCourseReveal'
import CourseSearch, { type CourseSearchItem } from './course-map/CourseSearch'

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
  careerLabel?: string
  viewLabel?: string
  onBack?: () => void
}

import { useTheme } from "@/lib/themeContext"
import { useCurriculumEditsContext } from "@/lib/curriculumEditsContext"
import CurriculumEditsBanner from "@/components/course-map/CurriculumEditsBanner"
import CreditLimitToast, { type CreditLimitRejection } from "@/components/course-map/CreditLimitToast"
import { resolveSharedStorageKey } from "@/lib/progressStorage"
import { balanceAutoCreditOverloads } from "@/lib/autoCreditBalance"
import { alternativeGroupOf, findUncountedAlternatives } from "@/lib/alternativeCourses"
import IsisInfraScenarioModal, { type InfraAnswers } from "@/components/course-map/IsisInfraScenarioModal"
import type { IsisInfraTransitionData } from "@/components/course-map/IsisInfraTransitionSection"
import {
  applyIsisInfraTransition,
  BOX_3302_CODE,
  detectInfraScenario,
  guessSeen1404or3302,
  isBox3302OpenFor,
  SCENARIO_TRACKED_CODES,
  scenarioApprovedCodes,
  getInfraTransitionChoices,
  isIsisInfraTransitionApplicable,
  saveInfraTransitionChoices,
  type InfraScenario,
  type InfraTransitionChoices,
} from "@/lib/isisInfraTransition"

// Preferencia de este navegador: el panel lateral queda abierto o cerrado como lo dejo el estudiante.
const SIDE_PANEL_STORAGE_KEY = 'prereq-radar-side-panel-open'

function readSidePanelPreference(): boolean {
  try {
    return window.localStorage.getItem(SIDE_PANEL_STORAGE_KEY) === '1'
  } catch {
    return true
  }
}

function saveSidePanelPreference(open: boolean) {
  try {
    window.localStorage.setItem(SIDE_PANEL_STORAGE_KEY, open ? '1' : '0')
  } catch {
    // Sin almacenamiento: el panel vuelve a su estado por defecto.
  }
}

// El panel lateral existe desde 1024 px (lg); en pantallas mas angostas se usa la hoja inferior.
function isWideScreen(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches
}

export default function CourseMap({ indexes: baseIndexes, storageKey, curriculumConfig, helpPanelId, helpPanelRuleset, isOldCurriculum: isOldCurriculumProp, courses: datasetCourses, scienceElectivesData, engineeringElectivesData, homologationsData: homologationsDataProp, referenceNewCurriculumCourses, careerLabel, viewLabel, onBack }: Readonly<CourseMapProps>) {
  // Fallback temporal de compatibilidad cuando el padre aun no provee datasets.
  const homologationsData: Homologations = homologationsDataProp ?? { newToOld: {}, oldToNew: {} }
  const newCurriculumCourses = referenceNewCurriculumCourses ?? []
  const { theme } = useTheme();
  const editsContext = useCurriculumEditsContext()
  const isEditing = editsContext?.isEditing ?? false
  const lastRename = editsContext?.lastRename ?? null
  const [completedCourses, setCompletedCourses] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)
  const [optionalChoices, setOptionalChoices] = useState<Map<string, OptionalCourseChoice>>(new Map())
  const [infoPanelCollapsed, setInfoPanelCollapsed] = useState(true)
  const isOldCurriculum = isOldCurriculumProp ?? curriculumConfig?.isOldCurriculum ?? false
  const otherVersionKey = useMemo(
    () => getCounterpartStorageKey(storageKey, curriculumConfig),
    [storageKey, curriculumConfig]
  )
  const { homologations, loadHomologations, applyHomologation, removeHomologationSync, clearHomologations } = useHomologationSync({ storageKey, otherVersionKey })
  // Panel lateral de escritorio (Progreso / Detalle / Historial) y su hoja en pantallas angostas.
  const [sidePanelOpen, setSidePanelOpen] = useState(readSidePanelPreference)
  const [sidePanelTab, setSidePanelTab] = useState<SidePanelTab>('progreso')
  const [progressSheetTab, setProgressSheetTab] = useState<'progreso' | 'historial' | null>(null)
  // Arrastrar siempre esta disponible: solo empieza si el mouse se mueve 6 px con el boton apretado.
  const isDragEnabled = true
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(null)
  const [moveSheetCourse, setMoveSheetCourse] = useState<Course | null>(null)

  // Transicion del DISC (solo pensum antiguo de Sistemas): los cupos de infraestructura se
  // cumplen con cursos nuevos segun el escenario, y la caja de ISIS-3302 se amplia si aplica.
  // Ver lib/isisInfraTransition.ts.
  const infraActive = isIsisInfraTransitionApplicable(curriculumConfig?.ruleset)
  const [infraChoices, setInfraChoices] = useState<InfraTransitionChoices>({ answered: true })
  const [showInfraModal, setShowInfraModal] = useState(false)
  // El escenario lo elige el estudiante (cuestionario o panel); antes de elegirlo, se deduce de lo marcado.
  const infraScenario = infraChoices.scenario ?? detectInfraScenario(completedCourses)
  // Caja de ISIS-3302: se abre segun lo que habia visto al llegar la transicion (la respuesta
  // guardada; antes de responder, lo marcado), no segun lo que apruebe despues.
  const infraSeen1404or3302 = infraChoices.scenario !== undefined
    ? Boolean(infraChoices.seen1404or3302)
    : Boolean(infraChoices.seen1404or3302) || guessSeen1404or3302(completedCourses)
  const infraBoxOpen = isBox3302OpenFor(infraScenario, infraSeen1404or3302)
  const infraBoxCourse = infraChoices.box3302Course ?? BOX_3302_CODE
  const baseCourses = useMemo(
    () => (infraActive ? applyIsisInfraTransition(datasetCourses, infraScenario, infraBoxOpen, infraBoxCourse) : datasetCourses),
    [infraActive, datasetCourses, infraScenario, infraBoxOpen, infraBoxCourse]
  )
  const updateInfraChoices = useCallback((next: InfraTransitionChoices) => {
    setInfraChoices(next)
    saveInfraTransitionChoices(next, storageKey)
  }, [storageKey])
  // El escenario manda sobre lo marcado: los cursos que da por vistos (ISIS-1304, ISIS-2203)
  // quedan aprobados y los que no, sin aprobar. Se repite si algo los cambia (limpiar el avance).
  const syncInfraCompleted = useCallback((scenario: InfraScenario) => {
    setCompletedCourses(previous => {
      const required = new Set(scenarioApprovedCodes(scenario))
      const next = new Set(previous)
      let changed = false
      for (const code of SCENARIO_TRACKED_CODES) {
        if (required.has(code) === next.has(code)) continue
        changed = true
        if (required.has(code)) next.add(code)
        else next.delete(code)
      }
      if (!changed) return previous
      saveCompletedCourses(next, storageKey)
      return next
    })
  }, [storageKey])
  const selectInfraScenario = useCallback((scenario: InfraScenario, extra: Partial<InfraTransitionChoices> = {}) => {
    updateInfraChoices({ ...infraChoices, ...extra, answered: true, scenario })
    syncInfraCompleted(scenario)
  }, [infraChoices, updateInfraChoices, syncInfraCompleted])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- repara lo marcado si otra accion (limpiar avance, formatear) quito o puso los cursos que fija el escenario
    if (infraActive && infraChoices.scenario) syncInfraCompleted(infraChoices.scenario)
  }, [infraActive, infraChoices.scenario, completedCourses, syncInfraCompleted])

  // Transicion de la reforma 2026-20 (solo pensums antiguos): evalua el caso del estudiante y
  // ajusta el pensum (CBU de 3 cr, Pensar-Comunicar-Colaborar, CLE adicional). De aqui en adelante
  // `courses` e `indexes` ya traen ese ajuste. Ver lib/generalEducationTransition.ts.
  const generalEducationOptions = useMemo(() => getGeneralEducationComplianceOptions(curriculumConfig?.ruleset), [curriculumConfig?.ruleset])
  const transitionActive = isTransitionApplicable(generalEducationOptions)
  const [transitionChoices, setTransitionChoices] = useState<TransitionChoices>(createEmptyTransitionChoices)
  const updateTransitionChoices = useCallback((update: (current: TransitionChoices) => TransitionChoices) => {
    setTransitionChoices(current => {
      const next = update(current)
      saveTransitionChoices(next, storageKey)
      return next
    })
  }, [storageKey])
  const transitionCandidates = useMemo(
    () => (transitionActive ? withTransitionCandidates(baseCourses) : baseCourses),
    [transitionActive, baseCourses]
  )
  const transitionEvaluation = useMemo(() => {
    if (!transitionActive) return null
    const approvedCredits = transitionCandidates.reduce((sum, course) => (completedCourses.has(course.code) ? sum + (course.credits || 0) : sum), 0)
    return evaluateReformTransition({ pensumCourses: transitionCandidates, completedCodes: completedCourses, choices: transitionChoices, approvedCredits })
  }, [transitionActive, transitionCandidates, completedCourses, transitionChoices])
  const layeredCourses = useMemo(
    () => (transitionEvaluation ? applyReformTransitionLayer(transitionCandidates, transitionEvaluation, completedCourses, transitionChoices) : baseCourses),
    [transitionEvaluation, transitionCandidates, completedCourses, transitionChoices, baseCourses]
  )
  // Lo que el mapa propone solo no debe pedir extracreditacion: si los ajustes automaticos de
  // arriba dejan un semestre sobre el tope normal (y sobre lo que ya traia el pensum oficial), se
  // reacomoda un curso a un semestre cercano con espacio. Ver lib/autoCreditBalance.ts.
  const courses = useMemo(() => {
    if (layeredCourses === datasetCourses) return datasetCourses
    // Las materias "una de las dos" suman una sola vez (sin mirar lo aprobado: marcar no mueve nada).
    const uncounted = new Set([...findUncountedAlternatives(datasetCourses), ...findUncountedAlternatives(layeredCourses)])
    return balanceAutoCreditOverloads({
      officialCourses: datasetCourses,
      courses: layeredCourses,
      normalCap: semester => resolveSemesterCreditLimits({
        curriculumConfig,
        storageKey,
        context: { semester, enrollmentSemester: semester, isIntersemestral: false, totalCredits: 0 },
      }).normal,
      countsTowardCap: course => !uncounted.has(course.code) && countsTowardConfiguredLoadLimit({ course, curriculumConfig }),
      isFreeMove: course => canMoveCourseFreelyByConfig(course, curriculumConfig),
    })
  }, [layeredCourses, datasetCourses, curriculumConfig, storageKey])
  const indexes = useMemo(() => (courses === datasetCourses ? baseIndexes : buildIndexes(courses)), [courses, datasetCourses, baseIndexes])
  const transitionColombiaCode = useMemo(() => (transitionActive ? findColombiaCommonCode(transitionCandidates) : null), [transitionActive, transitionCandidates])
  const [showTransitionCase, setShowTransitionCase] = useState(false)
  const [transitionCbuCourse, setTransitionCbuCourse] = useState<{ course: Course; role: 'cbu' | 'colombia-comun' } | null>(null)
  const [manualChecks, setManualChecks] = useState<ManualChecks>({})

  const {
    showAreasPanel,
    setShowAreasPanel,
    isAreaApplicable,
    areaSource,
    areaKeys,
    selectedAreas,
    toggleArea,
    selectAllAreas,
    clearAllAreas,
    getCourseAreas,
    areaLabels,
    areaCourseCounts,
  } = useAreaFilter(curriculumConfig, courses)

  const { startTour, hasTour, startTourIfFirstVisit } = useGuidedTour(defaultTour, mobileTour)

  useEffect(() => {
    setMounted(true)
    
    // Cargar cursos completados de AMBOS pensums para sincronización bidireccional
    const thisVersionCompleted = getCompletedCourses(storageKey)
    
    // También cargar del otro pensum
    const otherVersionCompleted = getCompletedCourses(otherVersionKey)
    
    // Combinar: cursos que estén completados en cualquier pensum
    const mergedCompleted = new Set([...thisVersionCompleted, ...otherVersionCompleted])
    
    setCompletedCourses(mergedCompleted)
    setOptionalChoices(getOptionalChoices(storageKey))
    setTransitionChoices(getTransitionChoices(storageKey))
    setManualChecks(getManualChecks(storageKey))
    if (isIsisInfraTransitionApplicable(curriculumConfig?.ruleset)) {
      const storedInfraChoices = getInfraTransitionChoices(storageKey)
      setInfraChoices(storedInfraChoices)
      setShowInfraModal(!storedInfraChoices.answered)
    }
    loadHomologations()
  }, [storageKey, otherVersionKey, loadHomologations, curriculumConfig?.ruleset])

  // Auto-inicio del tutorial la primera vez: espera a que `mounted` sea true (y por tanto ya se
  // haya vuelto a renderizar con las tarjetas/botones reales en el DOM, no el placeholder de
  // "Cargando...") antes de intentar resaltar elementos.
  useEffect(() => {
    if (!mounted || !hasTour) return
    const id = requestAnimationFrame(() => startTourIfFirstVisit())
    return () => cancelAnimationFrame(id)
  }, [mounted, hasTour, startTourIfFirstVisit])

  useEffect(() => {
    if (selectedCourseCode && !indexes.courseMap.has(selectedCourseCode)) {
      setSelectedCourseCode(null)
    }
  }, [selectedCourseCode, indexes.courseMap])

  // Al cambiar el codigo de un curso en modo edicion: sigue seleccionado y conserva su estado de
  // completado. Va declarado despues del efecto de arriba (que deja en null la seleccion del
  // codigo viejo) para que su setState gane; por eso compara con el valor del render y no con un
  // updater, que ya veria el null encolado.
  const handledRenameIdRef = useRef(0)
  useEffect(() => {
    if (!lastRename || lastRename.id === handledRenameIdRef.current) return
    handledRenameIdRef.current = lastRename.id
    const { from, to } = lastRename
    if (selectedCourseCode === from) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reacciona a un evento externo (renombrado en el contexto de ediciones)
      setSelectedCourseCode(to)
    }
    setCompletedCourses(previous => {
      if (!previous.has(from)) return previous
      const next = new Set(previous)
      next.delete(from)
      next.add(to)
      saveCompletedCourses(next, storageKey)
      return next
    })
  }, [lastRename, storageKey, selectedCourseCode])

  // Crear mapeo inverso para pensum antiguo: cursoAntiguo -> cursoNuevo
  const inverseHomologations = useMemo(() => {
    return buildInverseHomologationMap(homologations, isOldCurriculum)
  }, [homologations, isOldCurriculum])

  const replacedByMap = useMemo(() => {
    return buildReplacedByMap(optionalChoices)
  }, [optionalChoices])

  const courseStatuses = useMemo(
    () => calculateCourseStatuses(completedCourses, indexes, { getOfficialPrerequisite: getOfficialPrerequisiteExpr }),
    [completedCourses, indexes]
  )

  const maxCreditsPerSemester = resolveCurriculumMaxCreditsPerSemester(storageKey, curriculumConfig)

  // Limite duro al mover materias: el maximo posible (con extracreditacion). Pasar el tope
  // normal solo genera un aviso en el semestre (ver semesterCreditWarnings).
  const resolveCreditCapByContext = useCallback((context: {
    semester: number
    enrollmentSemester: number
    isIntersemestral: boolean
    totalCredits: number
  }) => {
    return resolveSemesterCreditLimits({ curriculumConfig, storageKey, context }).max
  }, [curriculumConfig, storageKey])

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

  // Ultimo movimiento rechazado por pasar el maximo de creditos: dispara la sacudida y el
  // resaltado de esos semestres y el mensaje flotante (se oculta solo a los 6 s).
  const [creditRejection, setCreditRejection] = useState<CreditLimitRejection | null>(null)
  const handleMoveRejectedByCreditLimit = useCallback((items: CreditLimitRejection['items']) => {
    setCreditRejection(previous => ({ id: (previous?.id ?? 0) + 1, items }))
  }, [])
  useEffect(() => {
    if (!creditRejection) return
    const timeout = setTimeout(() => setCreditRejection(null), 6000)
    return () => clearTimeout(timeout)
  }, [creditRejection])

  const { laidOutCoursesBySemester, moveCourse, resetLayout, addCustomSemester, addNextCustomSemester, customSemesters, removeCustomSemester, intersemestrals, toggleIntersemestral, renameCustomSemester, undoLastMove, canUndo, redoLastMove, canRedo, historyActions, futureActions, clearHistory } = useCourseLayout(
    courses,
    storageKey,
    curriculumConfig ? resolveCreditCapByContext : maxCreditsPerSemester,
    curriculumConfig ? shouldCountCourseTowardCap : undefined,
    canIgnorePrerequisitesForMovement,
    handleMoveRejectedByCreditLimit,
    transitionActive ? TRANSITION_VIRTUAL_CODES : undefined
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

  // Aviso de abajo: "Moviste X al semestre N · Deshacer", y al deshacer, "· Rehacer".
  const [moveNotice, setMoveNotice] = useState<MoveNotice | null>(null)
  const previousHistoryRef = useRef(historyActions)
  const pendingHistoryOpRef = useRef<'undo' | 'redo' | null>(null)
  useEffect(() => {
    const previous = previousHistoryRef.current
    previousHistoryRef.current = historyActions
    const op = pendingHistoryOpRef.current
    pendingHistoryOpRef.current = null
    const semesterName = (semester: number) => (displayLabelBySemester.get(semester) ?? `Semestre ${semester}`).toLowerCase()
    const othersText = (count: number) => (count > 0 ? ` y ${count} ${count === 1 ? 'materia más' : 'materias más'}` : '')
    // En desarrollo (StrictMode) un rehacer puede sumar mas de una entrada: basta con que crezca.
    let next: MoveNotice | null = null
    if (historyActions.length > previous.length) {
      const record = historyActions[historyActions.length - 1]
      const [primary, ...others] = record.moves
      if (primary) next = { id: record.timestamp, text: `Moviste ${primary.code}${othersText(others.length)} al ${semesterName(primary.to)}`, action: 'undo' }
    } else if (op === 'undo' && historyActions.length < previous.length) {
      const record = previous[previous.length - 1]
      const [primary, ...others] = record.moves
      if (primary) next = { id: Date.now(), text: `${primary.code}${othersText(others.length)} volvió al ${semesterName(primary.from)}`, action: 'redo' }
    }
    if (next) setMoveNotice(next)
  }, [historyActions, displayLabelBySemester])

  const handleUndoMove = useCallback(() => {
    if (!canUndo) return
    pendingHistoryOpRef.current = 'undo'
    undoLastMove()
  }, [canUndo, undoLastMove])

  const handleRedoMove = useCallback(() => {
    if (!canRedo) return
    pendingHistoryOpRef.current = 'redo'
    redoLastMove()
  }, [canRedo, redoLastMove])

  const closeMoveNotice = useCallback(() => setMoveNotice(null), [])

  // Ctrl+Z deshace y Ctrl+Y (o Ctrl+Shift+Z) rehace, salvo mientras se escribe o hay un modal abierto.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return
      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey) { event.preventDefault(); handleUndoMove() }
      else if (key === 'y' || (key === 'z' && event.shiftKey)) { event.preventDefault(); handleRedoMove() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [handleUndoMove, handleRedoMove])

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
      activationConstraint: { distance: 6 }
    }),
    useSensor(TouchSensor, { 
      // Para pantallas tactiles: sensibilidad reducida cuando está habilitado.
      activationConstraint: { delay: 300, tolerance: 8 }
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleAddSemester = useCallback(() => {
    addNextCustomSemester()
  }, [addNextCustomSemester])

  const handleInsertSemesterBetween = useCallback((leftSemester: number, rightSemester: number) => {
    addCustomSemester((leftSemester + rightSemester) / 2)
  }, [addCustomSemester])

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

  // Materias "una de las dos" (ISIS-3425 o ISIS-3710; Escritura II o Pensar, Comunicar y
  // Colaborar): en los totales por semestre suma solo una. Ver lib/alternativeCourses.ts.
  const uncountedAlternatives = useMemo(() => findUncountedAlternatives(courses, completedCourses, optionalChoices), [courses, completedCourses, optionalChoices])

  const semesterTotalCredits = useMemo(() => {
    const totals = new Map<number, number>()

    semesterOrder.forEach(semester => {
      const coursesInSemester = laidOutCoursesBySemester[semester] ?? []
      const total = coursesInSemester.reduce((sum, course) => {
        if (course.optionalGroup === 'additional-courses') return sum
        if (uncountedAlternatives.has(course.code)) return sum
        // La materia que cuenta como CLE o electiva se suma en la casilla que reemplaza, con los
        // mismos 3 creditos que le da el avance del semestre (calculateSemesterCreditsByRules).
        const choice = optionalChoices.get(course.code)
        if (choice?.replacesCourse && completedCourses.has(course.code) && completedCourses.has(choice.replacesCourse)) return sum
        const replacing = replacedByMap.get(course.code)
        if (replacing && completedCourses.has(replacing) && completedCourses.has(course.code)) {
          const replacingChoice = optionalChoices.get(replacing)
          const replacingCourse = indexes.courseMap.get(replacing)
          if (replacingChoice?.replacesCourse !== course.code || !replacingCourse) return sum
          return sum + replacementCredits(replacingCourse, replacingChoice, indexes.courseMap)
        }
        return sum + (course.credits ?? 0)
      }, 0)
      totals.set(semester, total)
    })

    return totals
  }, [semesterOrder, laidOutCoursesBySemester, uncountedAlternatives, optionalChoices, completedCourses, replacedByMap, indexes.courseMap])

  // Semestres que pasan el tope normal sin pasar el maximo: solo son validos estando
  // extracreditado. Se cuenta igual que el limite al mover (mismas exclusiones).
  const semesterCreditLoads = useMemo(() => {
    const loads = new Map<number, { load: number; normal: number | null; max: number | null }>()
    const enrollmentOrder = semesterOrder.filter(semester => !intersemestrals.includes(semester))

    semesterOrder.forEach(semester => {
      const load = (laidOutCoursesBySemester[semester] ?? []).reduce((sum, course) => {
        if (curriculumConfig && !shouldCountCourseTowardCap(course)) return sum
        if (uncountedAlternatives.has(course.code)) return sum
        return sum + (course.credits ?? 0)
      }, 0)
      const enrollmentIndex = enrollmentOrder.indexOf(semester)
      const { normal, max } = resolveSemesterCreditLimits({
        curriculumConfig,
        storageKey,
        context: {
          semester,
          enrollmentSemester: enrollmentIndex >= 0 ? enrollmentIndex + 1 : 1,
          isIntersemestral: intersemestrals.includes(semester),
          totalCredits: load,
        },
      })
      loads.set(semester, { load, normal, max })
    })

    return loads
  }, [semesterOrder, intersemestrals, laidOutCoursesBySemester, curriculumConfig, shouldCountCourseTowardCap, storageKey, uncountedAlternatives])

  const semesterCreditWarnings = useMemo(() => {
    const warnings = new Map<number, SemesterCreditWarning>()
    semesterCreditLoads.forEach(({ load, normal, max }, semester) => {
      if (typeof normal === 'number' && load > normal) warnings.set(semester, { load, normal, max: max ?? normal })
    })
    return warnings
  }, [semesterCreditLoads])

  // Si mover `course` a `targetSemester` pasaria el maximo de ese semestre: { total, max }.
  const getCreditOverflow = useCallback((course: Course, targetSemester: number) => {
    if (semesterByCourse.get(course.code) === targetSemester) return null
    const credits = curriculumConfig && !shouldCountCourseTowardCap(course) ? 0 : (course.credits ?? 0)
    const limits = semesterCreditLoads.get(targetSemester)
    if (!limits || credits === 0 || typeof limits.max !== 'number') return null
    const total = limits.load + credits
    return total > limits.max ? { total, max: limits.max } : null
  }, [semesterByCourse, curriculumConfig, shouldCountCourseTowardCap, semesterCreditLoads])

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

  const {
    showModal,
    modalCourse,
    setShowModal,
    setModalCourse,
    closeModal,
    showHomologationModal,
    homologationCourse,
    setHomologationCourse,
    closeHomologationModal,
    handleHomologationConfirm,
    showReverseHomologationModal,
    reverseHomologationCourse,
    setReverseHomologationCourse,
    closeReverseHomologationModal,
    handleReverseHomologationConfirm,
    showElectivasInfo,
    setShowElectivasInfo,
  } = useCourseMapModals({
    completedCourses,
    setCompletedCourses,
    applyHomologation,
    resolveUnifiedCompletionCodes,
  })

  // Un curso solo se marca/desmarca a mano si ya cumple sus prerrequisitos, o si ya quedo
  // homologado (la homologacion desde el panel de detalle si lo marca sin prerrequisitos).
  // `isHomologable` del dataset ya NO basta: dejaba marcar cursos del pensum antiguo sin requisitos.
  const isCourseHomologated = useCallback(
    (code: string) => homologations.has(code) || inverseHomologations.has(code),
    [homologations, inverseHomologations],
  )
  // Los cursos que fija el escenario de infraestructura solo se cambian desde el panel.
  const infraFixedCodes = useMemo(() => new Set(infraActive ? scenarioApprovedCodes(infraScenario) : []), [infraActive, infraScenario])
  const canToggleCourse = useCallback((code: string) => {
    if (infraFixedCodes.has(code)) return false
    // Con Pensar, Comunicar y Colaborar, a lo mucho una Escritura.
    if (transitionActive && isCommunicationToggleBlocked(code, completedCourses)) return false
    const status = courseStatuses.get(code) ?? 'locked'
    return status !== 'locked' || isCourseHomologated(code)
  }, [courseStatuses, isCourseHomologated, infraFixedCodes, transitionActive, completedCourses])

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

    if (!courseCodes.every(canToggleCourse)) return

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
  }, [canToggleCourse, completedCourses, optionalChoices, storageKey])

  // Codigos que impiden marcar cada semestre como completo (cursos que se marcarian pero siguen
  // bloqueados). El boton del semestre se deshabilita mientras haya alguno.
  const semesterCompletionBlockers = useMemo(() => {
    const blockers = new Map<number, string[]>()
    for (const [semester, semesterCourses] of Object.entries(laidOutCoursesBySemester)) {
      const codes = findSemesterCompletionBlockers(semesterCourses, completedCourses, courseStatuses, curriculumConfig, isCourseHomologated)
        .map(course => course.code)
      if (codes.length > 0) blockers.set(Number(semester), codes)
    }
    return blockers
  }, [laidOutCoursesBySemester, completedCourses, courseStatuses, curriculumConfig, isCourseHomologated])

  const handleMarkSemesterComplete = useCallback((semester: number) => {
    const semesterCourses = laidOutCoursesBySemester[semester] ?? []
    const newCompleted = new Set(completedCourses)
    const isCurrentlyComplete = semesterCourses.filter(countsForSemesterCompletion).every(course => completedCourses.has(course.code))
    // Marcar solo si todo lo que se marcaria esta desbloqueado; desmarcar siempre se permite.
    if (!isCurrentlyComplete && semesterCompletionBlockers.has(semester)) return
    
    semesterCourses.forEach(course => {
      if (isFlexibleCourse(course, curriculumConfig) && countsForSemesterCompletion(course)) {
        if (isCurrentlyComplete) {
          newCompleted.delete(course.code)
        } else {
          newCompleted.add(course.code)
        }
      }
    })
    
    saveCompletedCourses(newCompleted, storageKey)
    setCompletedCourses(newCompleted)
  }, [laidOutCoursesBySemester, completedCourses, storageKey, curriculumConfig, semesterCompletionBlockers])

  const handleCourseCardClick = useCallback((course: Course) => {
    if (!canToggleCourse(course.code)) return
    const willComplete = !completedCourses.has(course.code)
    handleCourseToggle(course.code)
    // Transicion: al aprobar un CBU se pregunta con que curso fue (antiguo de 2 cr o nuevo de 3 cr,
    // y su area), y del comun de Colombia, que version.
    if (transitionActive && willComplete) {
      const role = resolveTransitionRole(course, transitionColombiaCode)
      if (role === 'cbu' || role === 'colombia-comun') setTransitionCbuCourse({ course, role })
    }
  }, [canToggleCourse, handleCourseToggle, completedCourses, transitionActive, transitionColombiaCode])

  const handleOptionalChoice = useCallback((courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => {
    // Una casilla agrupada (el par de electivas 2+2, el grupo de CLE de 1) se llena entera.
    const filled = replacesCourse && countAs !== 'regular' ? resolveUnifiedCompletionCodes(replacesCourse) : []
    const alsoReplaces = filled.filter(code => code !== replacesCourse)
    const newChoices = new Map(optionalChoices)
    newChoices.set(courseCode, { courseCode, countAs, replacesCourse, ...(alsoReplaces.length > 0 ? { alsoReplaces } : {}) })
    setOptionalChoices(newChoices)
    saveOptionalChoices(newChoices, storageKey)

    if (replacesCourse && countAs !== 'regular') {
      const newCompleted = new Set(completedCourses)
      filled.forEach(code => newCompleted.add(code))
      setCompletedCourses(newCompleted)
      saveCompletedCourses(newCompleted, storageKey)
    }
  }, [optionalChoices, storageKey, completedCourses, resolveUnifiedCompletionCodes])

  const handleFormat = useCallback(() => {
    resetLayout()
    const empty = new Set<string>()
    saveCompletedCourses(empty, storageKey)
    setCompletedCourses(empty)

    const emptyChoices = new Map<string, OptionalCourseChoice>()
    saveOptionalChoices(emptyChoices, storageKey)
    setOptionalChoices(emptyChoices)

    clearHomologations()
  }, [resetLayout, storageKey])

  const handleClearAll = useCallback(() => {
    const empty = new Set<string>()
    saveCompletedCourses(empty, storageKey)
    setCompletedCourses(empty)
  }, [storageKey])

  const handleExportPdf = useCallback(() => {
    window.print()
  }, [])

  const handleGenerateShareLink = useCallback(() => {
    const payload = collectCurrentPlanPayload(storageKey)
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${buildShareHash(payload)}`

    if (!navigator.clipboard?.writeText) {
      window.prompt('Copia este enlace para guardar o compartir tu plan:', url)
      return
    }

    navigator.clipboard.writeText(url).then(
      () => alert('Enlace copiado al portapapeles. Guárdalo o compártelo para no perder tu progreso actual.'),
      () => window.prompt('Copia este enlace para guardar o compartir tu plan:', url)
    )
  }, [storageKey])

  // Detecta un plan compartido (#plan=...) en la URL: al montar (enlace abierto fresco en una
  // pestaña/carga nueva) Y en el evento 'hashchange' (el usuario ya tenia esta pagina abierta y
  // le agregaron/cambiaron el hash — los navegadores NO recargan la pagina solo por un cambio de
  // hash, asi que el efecto de montaje nunca dispara en ese caso; hashchange cubre ese hueco).
  const checkForSharedPlan = useCallback(() => {
    const clearHash = () => {
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }

    const result = parseSharedPlanFromHash(window.location.hash)
    if (result.status === 'absent') return

    if (result.status === 'invalid') {
      alert('El enlace de plan compartido no es válido o está dañado.')
      clearHash()
      return
    }

    // Los enlaces viejos de una version con Precalculo traen su clave propia; hoy comparte la de Calculo.
    const payload = { ...result.payload, storageKey: resolveSharedStorageKey(result.payload.storageKey) }
    if (payload.storageKey !== storageKey) {
      alert('Este enlace fue generado para una carrera o vista diferente a la que estás viendo. Ábrelo desde la página correspondiente.')
      clearHash()
      return
    }

    const shouldApply = !hasExistingProgress(storageKey) || window.confirm(
      'Este enlace contiene un plan guardado. ¿Deseas cargarlo? Esto reemplazará tu progreso actual guardado en este dispositivo para esta vista.'
    )
    clearHash()

    if (!shouldApply) return

    applySharedPlanPayload(payload)
    window.location.reload()
  }, [storageKey])

  // Guardado con useRef para no repetir el chequeo de montaje si React StrictMode invoca el
  // efecto dos veces en desarrollo (el listener de hashchange no necesita este guard: cada
  // evento es una ocurrencia real y distinta).
  const sharedLinkHandledRef = useRef(false)
  useEffect(() => {
    if (sharedLinkHandledRef.current) return
    sharedLinkHandledRef.current = true
    checkForSharedPlan()
  }, [checkForSharedPlan])

  useEffect(() => {
    window.addEventListener('hashchange', checkForSharedPlan)
    return () => window.removeEventListener('hashchange', checkForSharedPlan)
  }, [checkForSharedPlan])

  const {
    activeDragId,
    canMoveCourse,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    isDraggable,
  } = useCourseDragAndDrop({
    isDragEnabled,
    semesterByCourse,
    courseMap: indexes.courseMap,
    laidOutCoursesBySemester,
    curriculumConfig,
    canIgnorePrerequisitesForMovement,
    moveCourse,
  })

  // Mientras se arrastra: semestres donde la materia activa no cabe (pasaria el maximo).
  const dragCreditOverflow = useMemo(() => {
    const overflow = new Map<number, { total: number; max: number }>()
    const course = activeDragId ? indexes.courseMap.get(activeDragId) : undefined
    if (!course) return overflow
    semesterOrder.forEach(semester => {
      const result = getCreditOverflow(course, semester)
      if (result) overflow.set(semester, result)
    })
    return overflow
  }, [activeDragId, indexes.courseMap, semesterOrder, getCreditOverflow])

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

  // Cursos aprobados que cuentan, con los mismos creditos que el progreso (homologaciones y cursos
  // optativos que reemplazan una casilla ya resueltos).
  const countedCompletedCourses = useMemo(() => resolveCountedCompletedCourses({
    completedCourses,
    courseMap: indexes.courseMap,
    optionalChoices,
    replacedByMap,
    homologations,
    inverseHomologations,
  }), [completedCourses, indexes.courseMap, optionalChoices, replacedByMap, homologations, inverseHomologations])

  // Avance por area del pensum (categoria de cada curso).
  const areaProgress = useMemo(
    () => computeAreaProgress(courses, countedCompletedCourses, code => optionalChoices.get(code)?.replacesCourse ?? code),
    [courses, countedCompletedCourses, optionalChoices]
  )

  // Avance en los requisitos de grado de educacion general.
  const generalEducationProgress = useMemo(() => {
    if (!generalEducationOptions) return null
    const progress = computeGeneralEducationProgress(courses, countedCompletedCourses, generalEducationOptions)
    if (!transitionEvaluation) return progress
    // Transicion: el CBU se evalua en su propia seccion, y el CLE suma los creditos adicionales.
    const extraCle = transitionEvaluation.plan.extraCleCredits
    return progress
      .filter(item => item.requirement !== 'cbu')
      .map(item => {
        if (item.requirement !== 'cle' || extraCle === 0) return item
        const required = item.required + extraCle
        return { ...item, required, status: item.completed >= required ? 'met' as const : 'pending' as const }
      })
  }, [transitionEvaluation, generalEducationOptions, countedCompletedCourses, courses])

  // Prueba de Logro de Español (pensums antiguos) y tipo E / Epsilon (pensums antiguos con 100+
  // creditos al iniciar 2026-20) no se verifican contra el pensum: el estudiante los marca a mano.
  const generalEducationManualItems = useMemo(() => {
    if (!generalEducationOptions) return []
    const pruebaEspanol = Boolean(getElectivesInfoContent(curriculumConfig?.ruleset).pruebaLogroEspanol)
    const tipoEpsilon = Boolean(transitionEvaluation?.epsilon.applies)
    return buildManualRequirements({ pruebaEspanol, tipoEpsilon }, manualChecks)
  }, [generalEducationOptions, curriculumConfig?.ruleset, transitionEvaluation, manualChecks])
  const handleToggleManualCheck = useCallback((id: ManualCheckId) => {
    setManualChecks(current => {
      const next = toggleManualCheck(current, id)
      saveManualChecks(next, storageKey)
      return next
    })
  }, [storageKey])

  // Con total fijo en la configuracion (Sistemas: 134), ese es el total para graduarse, aunque las
  // transiciones cambien los creditos de algunos cursos (CBU de 3 cr, Pensar-Comunicar-Colaborar).
  // Sin total fijo, es la suma de los cursos del mapa.
  const totalCredits = useMemo(() => getCurriculumTotalCredits(courses, curriculumConfig), [courses, curriculumConfig])

  const transitionSteps = useMemo(() => (transitionEvaluation ? describeTransitionSteps(transitionEvaluation) : []), [transitionEvaluation])
  const transitionChecklist = useMemo(() => (transitionEvaluation ? {
    evaluation: transitionEvaluation,
    steps: transitionSteps,
    onToggleHad100: (value: boolean) => updateTransitionChoices(current => ({ ...current, had100Credits: value })),
    onOpenCase: () => setShowTransitionCase(true),
  } : null), [transitionEvaluation, transitionSteps, updateTransitionChoices])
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

  const engineeringElectiveSemesters = useMemo(() => {
    if (!engineeringElectivesData?.semesters) return [] as Array<{ semester: string; candidates: Array<{ code: string; name: string }> }>
    return Object.entries(engineeringElectivesData.semesters)
      .map(([semester, candidates]) => ({ semester, candidates }))
      .sort((a, b) => b.semester.localeCompare(a.semester))
  }, [engineeringElectivesData])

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

    if (currentlyMappedOld === selectedCourse.code) {
      const codesToRemove = resolveUnifiedCompletionCodes(newCourseCode)
      const { newCompleted } = removeHomologationSync(
        newCourseCode,
        codesToRemove,
        completedCourses,
        selectedCourse.code
      )
      setCompletedCourses(newCompleted)
      return
    }

    const extraCodes = [
      ...resolveUnifiedCompletionCodes(newCourseCode),
      ...resolveUnifiedCompletionCodes(selectedCourse.code),
    ]
    const { newCompleted } = applyHomologation(newCourseCode, selectedCourse.code, completedCourses, extraCodes)
    setCompletedCourses(newCompleted)
  }, [isOldCurriculum, selectedCourse, homologations, completedCourses, applyHomologation, removeHomologationSync, resolveUnifiedCompletionCodes])

  const handleScienceElectiveSelectionToggle = useCallback((sourceCourseCode: string) => {
    if (!selectedCourse) return
    if (!isScientificElectiveCode(selectedCourse.code)) return

    const currentSource = homologations.get(selectedCourse.code)
    const unifiedCodes = resolveUnifiedCompletionCodes(selectedCourse.code)

    if (currentSource === sourceCourseCode) {
      const { newCompleted } = removeHomologationSync(selectedCourse.code, unifiedCodes, completedCourses)
      setCompletedCourses(newCompleted)
      return
    }

    const { newCompleted } = applyHomologation(selectedCourse.code, sourceCourseCode, completedCourses, unifiedCodes)
    setCompletedCourses(newCompleted)
  }, [selectedCourse, isScientificElectiveCode, homologations, completedCourses, applyHomologation, removeHomologationSync, resolveUnifiedCompletionCodes])

  const handleEngineeringElectiveSelectionToggle = useCallback((sourceCourseCode: string) => {
    if (!selectedCourse) return
    if (!isEngineeringElectiveCode(selectedCourse.code)) return

    const currentSource = homologations.get(selectedCourse.code)
    const unifiedCodes = resolveUnifiedCompletionCodes(selectedCourse.code)

    if (currentSource === sourceCourseCode) {
      const { newCompleted } = removeHomologationSync(selectedCourse.code, unifiedCodes, completedCourses)
      setCompletedCourses(newCompleted)
      return
    }

    const { newCompleted } = applyHomologation(selectedCourse.code, sourceCourseCode, completedCourses, unifiedCodes)
    setCompletedCourses(newCompleted)
  }, [selectedCourse, isEngineeringElectiveCode, homologations, completedCourses, applyHomologation, removeHomologationSync, resolveUnifiedCompletionCodes])

  // Solo los prerrequisitos directos de la materia seleccionada (depth: 1), para resaltar y
  // conectar con lineas. Antes se mostraba la cadena completa de ancestros con depth: Infinity
  // (buildSubgraph ya resuelve BFS + proteccion contra ciclos para eso); se dejo asi por
  // preferencia del usuario, pero si hace falta volver a la ruta completa, restaurar esta linea:
  // buildSubgraph(selectedCourseCode, indexes, 'Prereqs', Infinity)
  const prereqSubgraph = useMemo(
    () => (!infoPanelCollapsed && selectedCourseCode) ? buildSubgraph(selectedCourseCode, indexes, 'Prereqs', 1) : null,
    [selectedCourseCode, infoPanelCollapsed, indexes]
  )
  const selectedPrereqSet = useMemo(
    () => new Set((prereqSubgraph?.nodes ?? []).filter(n => n.id !== selectedCourseCode).map(n => n.id)),
    [prereqSubgraph, selectedCourseCode]
  )
  const prereqPathEdges = useMemo(() => prereqSubgraph?.edges ?? [], [prereqSubgraph])

  // Materias que se desbloquean directamente al completar la seleccionada (mode: 'Dependents',
  // depth: 1) — mismo criterio de "solo directos" que prereqSubgraph arriba, mirando hacia
  // adelante en vez de hacia atras.
  const dependentSubgraph = useMemo(
    () => (!infoPanelCollapsed && selectedCourseCode) ? buildSubgraph(selectedCourseCode, indexes, 'Dependents', 1) : null,
    [selectedCourseCode, infoPanelCollapsed, indexes]
  )
  const selectedDependentSet = useMemo(
    () => new Set((dependentSubgraph?.nodes ?? []).filter(n => n.id !== selectedCourseCode).map(n => n.id)),
    [dependentSubgraph, selectedCourseCode]
  )
  const dependentPathEdges = useMemo(() => dependentSubgraph?.edges ?? [], [dependentSubgraph])

  // El overlay pinta ambos grupos de flechas en un solo SVG; se etiqueta cada arista con su
  // tipo para que PrereqPathOverlay elija el color (ver --path-arrow vs --path-arrow-dependent).
  const coursePathEdges = useMemo(() => [
    ...prereqPathEdges.map(edge => ({ ...edge, kind: 'prereq' as const })),
    ...dependentPathEdges.map(edge => ({ ...edge, kind: 'dependent' as const })),
  ], [prereqPathEdges, dependentPathEdges])

  const selectedCoreqSet = useMemo(
    () => (infoPanelCollapsed ? new Set<string>() : new Set(selectedCourse?.coreq ?? [])),
    [selectedCourse, infoPanelCollapsed]
  )

  const selectedCanToggle = Boolean(selectedCourse && canToggleCourse(selectedCourse.code))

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
      const areaAccent = areaSource[k] ?? AREA_ACCENTS[k as keyof typeof AREA_ACCENTS]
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

  // Buscador de cursos (campo de escritorio y lupa del encabezado de celular): todos los cursos
  // del mapa en orden de semestre, aunque el filtro de areas oculte algunos (al elegirlo se vuelve
  // a mostrar su area).
  const searchEntries = useMemo<CourseSearchItem[]>(() => semesterOrder.flatMap(semester =>
    (laidOutCoursesBySemester[semester] ?? []).map(course => ({
      code: course.code,
      name: course.name,
      aliases: getEquivalentCodes(course.code),
      semesterLabel: displayLabelBySemester.get(semester),
      completed: completedCourses.has(course.code),
    }))
  ), [semesterOrder, laidOutCoursesBySemester, displayLabelBySemester, completedCourses])

  const mapRef = useRef<HTMLElement>(null)
  const revealCourse = useCourseReveal(mapRef)
  const openDetailTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(openDetailTimeoutRef.current), [])

  // Al elegir un resultado: se selecciona el curso, se abre su detalle y se lleva a la vista
  // resaltado. En celular y tablet el detalle es una hoja que tapa el mapa, asi que se abre un
  // momento despues, cuando ya se vio donde quedo el curso.
  const handleSearchSelect = useCallback((code: string) => {
    const course = indexes.courseMap.get(code)
    if (!course) return

    const courseAreaKeys = new Set(getCourseAreas(course).map(resolveAreaAccentKey))
    if (isAreaApplicable && courseAreaKeys.size > 0 && ![...courseAreaKeys].some(key => selectedAreas.has(key))) {
      courseAreaKeys.forEach(toggleArea)
    }

    setSelectedCourseCode(code)
    clearTimeout(openDetailTimeoutRef.current)
    if (window.matchMedia?.('(min-width: 1024px)').matches) {
      setInfoPanelCollapsed(false)
    } else {
      setInfoPanelCollapsed(true)
      openDetailTimeoutRef.current = setTimeout(() => setInfoPanelCollapsed(false), 900)
    }
    revealCourse(code)
  }, [indexes.courseMap, getCourseAreas, isAreaApplicable, selectedAreas, toggleArea, revealCourse])

  // "Una de las dos" (Web o Sistemas Empresariales, por ejemplo): si ya vio una, la otra se ve
  // como no necesaria, pero se puede seguir marcando u homologando. Ver lib/alternativeCourses.ts.
  const alternativeTakenBy = useMemo(() => {
    const groups = new Map<string, Course[]>()
    indexes.courseMap.forEach(course => {
      const group = alternativeGroupOf(course)
      if (group) groups.set(group, [...(groups.get(group) ?? []), course])
    })
    const takenBy = new Map<string, string>()
    groups.forEach(members => {
      const taken = members.find(course => completedCourses.has(course.code))
      if (!taken) return
      members.forEach(course => {
        if (!completedCourses.has(course.code) && course.transitionStatus !== 'not-needed') takenBy.set(course.code, taken.code)
      })
    })
    return takenBy
  }, [indexes.courseMap, completedCourses])

  const { renderSemesterCourses, renderSemesterCourseRows } = useCourseNodeRenderer({
    courseStatuses,
    resolveChoiceForCourse,
    replacedByMap,
    resolveCourseDisplayNameByCode,
    selectedPrereqSet,
    selectedDependentSet,
    selectedCoreqSet,
    getCourseAccent,
    isPairableProfessionalElective,
    isOldCurriculum,
    completedCourses,
    inverseHomologations,
    isScientificElectiveCode,
    isEngineeringElectiveCode,
    homologations,
    scienceElectiveNameByCode,
    engineeringElectiveNameByCode,
    selectedCourseCode,
    infoPanelCollapsed,
    curriculumConfig,
    isDragEnabled,
    isDraggable,
    handleUnifiedGroupToggle,
    setSelectedCourseCode,
    setInfoPanelCollapsed,
    handleCourseCardClick,
    isGroupableCLE,
    hasArea: (course) => getCourseAreas(course).length > 0,
    isEditing,
    alternativeTakenBy,
  })

  if (!mounted) {
    return (
      <div className="flex h-[600px] items-center justify-center rounded-lg border border-gray-300 bg-white">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  // Panel lateral: el detalle de un curso abierto manda (pestaña Detalle); si no, la pestaña que
  // eligio el estudiante. Abrir un detalle muestra el panel aunque estuviera cerrado.
  const detailOpen = Boolean(selectedCourse) && !infoPanelCollapsed
  const effectivePanelTab: SidePanelTab = detailOpen ? 'detalle' : sidePanelTab
  const sidePanelVisible = sidePanelOpen || detailOpen

  const openPanelTab = (tab: 'progreso' | 'historial') => {
    if (isWideScreen()) {
      if (sidePanelVisible && !detailOpen && sidePanelTab === tab) {
        setSidePanelOpen(false)
        saveSidePanelPreference(false)
        return
      }
      setSidePanelOpen(true)
      saveSidePanelPreference(true)
      setSidePanelTab(tab)
      setInfoPanelCollapsed(true)
    } else {
      setProgressSheetTab(tab)
    }
  }

  const handleCloseSidePanel = () => {
    setSidePanelOpen(false)
    saveSidePanelPreference(false)
    setInfoPanelCollapsed(true)
  }

  const handleSelectPanelTab = (tab: SidePanelTab) => {
    setSidePanelTab(tab)
    // Si el panel se abrio desde una materia, cambiar a Progreso o Historial no debe cerrarlo.
    setSidePanelOpen(true)
    if (tab === 'detalle') {
      if (selectedCourse) setInfoPanelCollapsed(false)
    } else {
      setInfoPanelCollapsed(true)
    }
  }

  const requirementsSummary = generalEducationProgress && generalEducationProgress.length > 0
    ? summarizeGeneralEducation(generalEducationProgress, generalEducationManualItems, transitionChecklist)
    : null

  const viewOptions = curriculumConfig?.faculty && curriculumConfig?.career
    ? getCareerViews(curriculumConfig.faculty, curriculumConfig.career).map(view => ({
        id: view.id,
        label: view.label,
        href: `/${curriculumConfig.faculty}/${curriculumConfig.career}/${view.id}/`,
      }))
    : []

  // Versiones de ingreso (Calculo Diferencial / Precalculo) del mismo pensum: vistas con el mismo `variantGroup`.
  const entryOptions = (() => {
    if (!curriculumConfig?.faculty || !curriculumConfig?.career) return []
    const views = getCareerViews(curriculumConfig.faculty, curriculumConfig.career)
    const groupOf = (view: (typeof views)[number]) => ('variantGroup' in view ? (view.variantGroup as string | undefined) : undefined)
    const currentView = views.find(view => view.id === curriculumConfig.viewId)
    const group = currentView ? groupOf(currentView) : undefined
    if (!group) return []
    return views
      .filter(view => groupOf(view) === group)
      .map(view => ({
        id: view.id,
        label: 'entry' in view && view.entry === 'precalculo' ? 'Precálculo' : 'Cálculo Diferencial',
        href: `/${curriculumConfig.faculty}/${curriculumConfig.career}/${view.id}/`,
      }))
  })()

  const toolbarProps: CourseMapToolbarProps = {
    curriculumConfig,
    reformStatusLabel,
    onBack,
    careerLabel,
    viewLabel,
    viewOptions,
    entryOptions,
    onFormat: handleFormat,
    onResetLayout: resetLayout,
    onOpenHistory: () => openPanelTab('historial'),
    isAreaApplicable,
    showAreasPanel,
    onToggleAreasPanel: () => setShowAreasPanel(prev => !prev),
    areaKeys,
    areaSource,
    selectedAreas,
    areaLabels,
    areaCourseCounts,
    onToggleArea: toggleArea,
    onSelectAllAreas: selectAllAreas,
    onClearAllAreas: clearAllAreas,
    hasTour,
    onStartTour: startTour,
    onOpenElectivasInfo: () => setShowElectivasInfo(true),
    onExportPdf: handleExportPdf,
    onGenerateShareLink: handleGenerateShareLink,
    onClearAll: handleClearAll,
    searchEntries,
    onSelectSearchResult: handleSearchSelect,
    completedCredits,
    totalCredits,
    requirementsSummary,
    onOpenProgress: () => openPanelTab('progreso'),
    isSidePanelOpen: sidePanelVisible,
    theme,
  }

  const detailPanelProps: CourseDetailPanelProps = {
    alternativeTakenBy: selectedCourse ? alternativeTakenBy.get(selectedCourse.code) : undefined,
    faculty: curriculumConfig?.faculty,
    career: curriculumConfig?.career,
    selectedCourse,
    selectedCourseStatus,
    selectedCanToggle,
    selectedCourseAreas,
    completedCourses,
    indexes,
    getCourseAccent,
    isOldCurriculum,
    selectedCourseHomologationCandidates,
    homologations,
    onDetailHomologationToggle: handleDetailHomologationToggle,
    isScientificElectiveCode,
    scienceElectiveSemesters,
    scienceElectivesSemester,
    onScienceElectiveToggle: handleScienceElectiveSelectionToggle,
    isEngineeringElectiveCode,
    engineeringElectiveSemesters,
    engineeringElectivesSemester,
    onEngineeringElectiveToggle: handleEngineeringElectiveSelectionToggle,
    theme,
    onToggleCourse: handleCourseCardClick,
    onClose: () => {
      setInfoPanelCollapsed(true)
      setSidePanelTab('progreso')
    },
    onRequestMove: setMoveSheetCourse,
    extraContent: transitionActive && selectedCourse ? (() => {
      const role = resolveTransitionRole(selectedCourse, transitionColombiaCode)
      const controlRole = role === 'cbu' || role === 'colombia-comun' || role === 'escritura-2' ? role : null
      if (!controlRole && !selectedCourse.transitionNote) return null
      return (
        <TransitionCourseControls
          course={selectedCourse}
          completed={completedCourses.has(selectedCourse.code)}
          role={controlRole}
          choices={transitionChoices}
          onChange={updateTransitionChoices}
          theme={theme}
        />
      )
    })() : null,
  }

  const moveSheetCurrentSemester = moveSheetCourse ? semesterByCourse.get(moveSheetCourse.code) : undefined

  const infraTransition: IsisInfraTransitionData | null = infraActive ? {
    scenario: infraScenario,
    box3302Open: infraBoxOpen,
    box3302Course: infraBoxCourse,
    seen1404or3302: infraSeen1404or3302,
    onSelectScenario: scenario => selectInfraScenario(scenario),
    onSelectBox3302Course: code => updateInfraChoices({
      ...infraChoices,
      answered: true,
      scenario: infraScenario,
      box3302Course: code === BOX_3302_CODE ? undefined : code,
    }),
    onToggleSeen1404or3302: value => updateInfraChoices({ ...infraChoices, answered: true, scenario: infraScenario, seen1404or3302: value }),
    onOpenQuestions: () => setShowInfraModal(true),
  } : null

  const handleConfirmInfraAnswers = (answers: InfraAnswers) => {
    const scenario: InfraScenario = answers.seen1304 && answers.seen2203 ? 3 : answers.seen1304 ? 2 : 1
    selectInfraScenario(scenario, { seen1404or3302: answers.seen1404or3302 })
    setShowInfraModal(false)
  }

  const progressPanel = (
    <ProgressPanel
      progressPercent={progressPercent}
      completedCredits={completedCredits}
      totalCredits={totalCredits}
      progressCareerLabel={progressCareerLabel}
      theme={theme}
      generalEducationProgress={generalEducationProgress}
      generalEducationManualItems={generalEducationManualItems}
      onToggleGeneralEducationManualCheck={handleToggleManualCheck}
      onOpenGeneralEducationInfo={() => setShowElectivasInfo(true)}
      generalEducationTransition={transitionChecklist}
      infraTransition={infraTransition}
      areaProgress={areaProgress}
      areaAccents={areaSource}
    />
  )

  const historyPanel = (
    <HistoryPanel
      historyActions={historyActions ?? []}
      futureActions={futureActions ?? []}
      onUndo={handleUndoMove}
      onRedo={handleRedoMove}
      onClearHistory={clearHistory}
      displayLabelBySemester={displayLabelBySemester}
      resolveCourseDisplayNameByCode={resolveCourseDisplayNameByCode}
      theme={theme}
    />
  )

  return (
    <>
    <div data-testid="course-map-interactive" className="m-mapa print:hidden flex h-[100svh] flex-col overflow-hidden">
      <CourseMapToolbar {...toolbarProps} />
      <CurriculumEditsBanner theme={theme} />

      <div className="flex min-h-0 flex-1">
          <main ref={mapRef} className="min-w-0 flex-1 overflow-auto px-1.5 pt-2 sm:px-2 sm:pt-3">
            <div className="hidden sm:block" data-testid="semester-columns-desktop">
            <SemesterColumnsGrid
              sensors={sensors}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
              activeDragId={activeDragId}
              semesterOrder={semesterOrder}
              laidOutCoursesBySemester={laidOutCoursesBySemester}
              baseSemesters={baseSemesters}
              customSemesters={customSemesters}
              intersemestrals={intersemestrals}
              semesterCredits={semesterCredits}
              semesterTotalCredits={semesterTotalCredits}
              displayLabelBySemester={displayLabelBySemester}
              completedCourses={completedCourses}
              isAreaApplicable={isAreaApplicable}
              selectedAreas={selectedAreas}
              getCourseAreas={getCourseAreas}
              onRemoveSemester={handleRemoveSemester}
              onInsertSemesterBetween={handleInsertSemesterBetween}
              onAppendSemester={handleAddSemester}
              onToggleIntersemestral={toggleIntersemestral}
              onMarkSemesterComplete={handleMarkSemesterComplete}
              semesterCompletionBlockers={semesterCompletionBlockers}
              semesterCreditWarnings={semesterCreditWarnings}
              dragCreditOverflow={dragCreditOverflow}
              creditRejection={creditRejection}
              moveEmptySemesterLeft={moveEmptySemesterLeft}
              moveEmptySemesterRight={moveEmptySemesterRight}
              renderSemesterCourses={renderSemesterCourses}
              indexes={indexes}
              courseStatuses={courseStatuses}
              resolveChoiceForCourse={resolveChoiceForCourse}
              isPairableProfessionalElective={isPairableProfessionalElective}
              replacedByMap={replacedByMap}
              resolveCourseDisplayNameByCode={resolveCourseDisplayNameByCode}
              isOldCurriculum={isOldCurriculum}
              inverseHomologations={inverseHomologations}
              isScientificElectiveCode={isScientificElectiveCode}
              isEngineeringElectiveCode={isEngineeringElectiveCode}
              homologations={homologations}
              scienceElectiveNameByCode={scienceElectiveNameByCode}
              engineeringElectiveNameByCode={engineeringElectiveNameByCode}
              curriculumConfig={curriculumConfig}
              theme={theme}
              getCourseAccent={getCourseAccent}
              infoPanelCollapsed={infoPanelCollapsed}
              prereqPathEdges={coursePathEdges}
            />
            </div>

            <MobileSemesterList
              className="sm:hidden"
              semesterOrder={semesterOrder}
              laidOutCoursesBySemester={laidOutCoursesBySemester}
              baseSemesters={baseSemesters}
              customSemesters={customSemesters}
              intersemestrals={intersemestrals}
              semesterCredits={semesterCredits}
              semesterTotalCredits={semesterTotalCredits}
              displayLabelBySemester={displayLabelBySemester}
              completedCourses={completedCourses}
              isAreaApplicable={isAreaApplicable}
              selectedAreas={selectedAreas}
              getCourseAreas={getCourseAreas}
              renderSemesterCourseRows={renderSemesterCourseRows}
              onToggleIntersemestral={toggleIntersemestral}
              onMarkSemesterComplete={handleMarkSemesterComplete}
              semesterCompletionBlockers={semesterCompletionBlockers}
              semesterCreditWarnings={semesterCreditWarnings}
              creditRejection={creditRejection}
              onRemoveSemester={handleRemoveSemester}
              moveEmptySemesterLeft={moveEmptySemesterLeft}
              moveEmptySemesterRight={moveEmptySemesterRight}
              onAppendSemester={handleAddSemester}
              onInsertSemesterBetween={handleInsertSemesterBetween}
              theme={theme}
            />
          </main>

        {sidePanelVisible && (
          <SidePanel
            tab={effectivePanelTab}
            onSelectTab={handleSelectPanelTab}
            onClose={handleCloseSidePanel}
            theme={theme}
            progress={progressPanel}
            detail={selectedCourse ? (
              <CourseDetailDesktopPanel {...detailPanelProps} embedded />
            ) : (
              <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                Haz clic en una materia para ver aquí su detalle: qué pide, qué abre, la regla oficial y sus equivalencias.
              </p>
            )}
            history={historyPanel}
          />
        )}
      </div>

      {selectedCourse && !infoPanelCollapsed && (
        <CourseDetailMobilePanel {...detailPanelProps} />
      )}

      {progressSheetTab && (
        <SidePanelSheet
          tab={progressSheetTab}
          onSelectTab={(tab) => { if (tab !== 'detalle') setProgressSheetTab(tab) }}
          onClose={() => setProgressSheetTab(null)}
          theme={theme}
          progress={progressPanel}
          history={historyPanel}
        />
      )}

          {moveSheetCourse && (
            <MoveCourseSheet
              course={moveSheetCourse}
              currentSemester={moveSheetCurrentSemester}
              semesterOrder={semesterOrder}
              displayLabelBySemester={displayLabelBySemester}
              semesterCredits={semesterCredits}
              semesterTotalCredits={semesterTotalCredits}
              intersemestrals={intersemestrals}
              canMoveCourse={canMoveCourse}
              getCreditOverflow={getCreditOverflow}
              resolveCourseDisplayNameByCode={resolveCourseDisplayNameByCode}
              onConfirmMove={(targetSemester) => {
                moveCourse(moveSheetCourse.code, targetSemester, (laidOutCoursesBySemester[targetSemester] ?? []).length)
                setMoveSheetCourse(null)
              }}
              onClose={() => setMoveSheetCourse(null)}
              theme={theme}
            />
          )}

      {showModal && modalCourse && (
        <OptionalCourseModal
          course={modalCourse}
          otherCourse={null}
          availableCLEs={availableCLEs}
          availableElectivas={availableElectivas}
          availableCientificas={availableCientificas}
          completedCourses={completedCourses}
          onChoice={handleOptionalChoice}
          onClose={closeModal}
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

      {moveNotice && !creditRejection && (
        <MoveNoticeToast notice={moveNotice} onUndo={handleUndoMove} onRedo={handleRedoMove} onClose={closeMoveNotice} />
      )}

      {creditRejection && (
        <CreditLimitToast
          rejection={creditRejection}
          displayLabelBySemester={displayLabelBySemester}
          onClose={() => setCreditRejection(null)}
          theme={theme}
        />
      )}

      {showInfraModal && infraActive && (
        <IsisInfraScenarioModal
          initial={{ seen1304: infraScenario >= 2, seen2203: infraScenario === 3, seen1404or3302: infraSeen1404or3302 }}
          onConfirm={handleConfirmInfraAnswers}
          onClose={() => { selectInfraScenario(infraScenario); setShowInfraModal(false) }}
          theme={theme}
        />
      )}
      {showTransitionCase && transitionEvaluation && (
        <TransitionCaseModal
          evaluation={transitionEvaluation}
          steps={transitionSteps}
          onClose={() => setShowTransitionCase(false)}
          theme={theme}
        />
      )}

      {transitionCbuCourse && (
        <TransitionCbuTypeModal
          course={transitionCbuCourse.course}
          role={transitionCbuCourse.role}
          choices={transitionChoices}
          theme={theme}
          onClose={() => setTransitionCbuCourse(null)}
          onChoose={(update) => {
            updateTransitionChoices(update)
            setTransitionCbuCourse(null)
          }}
        />
      )}

      {showElectivasInfo && (
        <ElectivasInfoModal
          curriculumConfig={curriculumConfig}
          onClose={() => setShowElectivasInfo(false)}
        />
      )}

    </div>
    <div data-testid="course-map-print-view" className="hidden print:block">
      <PlanPrintView
        careerLabel={careerLabel}
        viewLabel={viewLabel}
        semesterOrder={semesterOrder}
        displayLabelBySemester={displayLabelBySemester}
        laidOutCoursesBySemester={laidOutCoursesBySemester}
        semesterTotalCredits={semesterTotalCredits}
        completedCourses={completedCourses}
      />
    </div>
    </>
  )
}