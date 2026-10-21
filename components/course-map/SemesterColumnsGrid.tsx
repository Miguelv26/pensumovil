import { DndContext, DragOverlay, closestCenter, type DragEndEvent, type DragStartEvent, type useSensors } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'framer-motion'
import { useRef, type ReactNode } from 'react'
import SemesterColumn from '@/components/SemesterColumn'
import CourseNode from '@/components/CourseNode'
import PrereqPathOverlay, { type PrereqPathEdge } from './PrereqPathOverlay'
import { resolveAreaAccentKey, type CourseAccent } from '@/lib/courseAccents'
import type { Course, CourseStatus, CurriculumConfig, Indexes } from '@/lib/types'
import { countsForSemesterCompletion, type SemesterCreditWarning } from '@/lib/curriculumConfig'
import type { CreditLimitRejection } from './CreditLimitToast'
import type { OptionalCourseChoice } from '@/lib/storage'

export type SemesterColumnsGridProps = {
  // Drag and drop
  sensors: ReturnType<typeof useSensors>
  onDragStart: (event: DragStartEvent) => void
  onDragEnd: (event: DragEndEvent) => void
  onDragCancel?: () => void
  activeDragId: string | null

  // Datos de semestres
  semesterOrder: number[]
  laidOutCoursesBySemester: Record<number, Course[]>
  baseSemesters: number[]
  customSemesters: number[]
  intersemestrals: number[]
  semesterCredits: Map<number, number>
  semesterTotalCredits: Map<number, number>
  displayLabelBySemester: Map<number, string | undefined>
  completedCourses: Set<string>

  // Filtro de areas
  isAreaApplicable: boolean
  selectedAreas: Set<string>
  getCourseAreas: (course?: Course | null) => string[]

  // Ruta de prerrequisitos de la materia seleccionada (lineas del overlay)
  prereqPathEdges: PrereqPathEdge[]

  // Acciones de columna
  onRemoveSemester: (semester: number) => void
  onInsertSemesterBetween: (leftSemester: number, rightSemester: number) => void
  onAppendSemester: () => void
  onToggleIntersemestral: (semester: number) => void
  onMarkSemesterComplete: (semester: number) => void
  semesterCompletionBlockers?: Map<number, string[]>
  semesterCreditWarnings?: Map<number, SemesterCreditWarning>
  dragCreditOverflow?: Map<number, { total: number; max: number }>
  creditRejection?: CreditLimitRejection | null
  moveEmptySemesterLeft: (semester: number) => void
  moveEmptySemesterRight: (semester: number) => void

  // Renderizado de tarjetas (de useCourseNodeRenderer)
  renderSemesterCourses: (semesterCourses: Course[]) => ReactNode[]

  // Datos para el DragOverlay (tarjeta "fantasma" que sigue al cursor)
  indexes: Indexes
  courseStatuses: Map<string, CourseStatus>
  resolveChoiceForCourse: (course: Course) => OptionalCourseChoice | undefined
  isPairableProfessionalElective: (course: Course) => boolean
  replacedByMap: Map<string, string>
  resolveCourseDisplayNameByCode: (code?: string) => string | undefined
  isOldCurriculum: boolean
  inverseHomologations: Map<string, string>
  isScientificElectiveCode: (code: string) => boolean
  isEngineeringElectiveCode: (code: string) => boolean
  homologations: Map<string, string>
  scienceElectiveNameByCode: Map<string, string>
  engineeringElectiveNameByCode: Map<string, string>
  curriculumConfig?: CurriculumConfig
  theme: 'light' | 'dark'
  getCourseAccent: (code: string) => CourseAccent
  infoPanelCollapsed: boolean
}

/**
 * El DndContext, el grid horizontal de columnas de semestre, y el DragOverlay (la
 * tarjeta que sigue al cursor mientras se arrastra un curso). Extraido de
 * components/CourseMap.tsx para reducir su tamaño; el renderizado de cada tarjeta de
 * curso individual vive en lib/hooks/useCourseNodeRenderer.tsx y se recibe ya listo
 * via la prop renderSemesterCourses.
 */
export default function SemesterColumnsGrid({
  sensors,
  onDragStart,
  onDragEnd,
  onDragCancel,
  activeDragId,
  semesterOrder,
  laidOutCoursesBySemester,
  baseSemesters,
  customSemesters,
  intersemestrals,
  semesterCredits,
  semesterTotalCredits,
  displayLabelBySemester,
  completedCourses,
  isAreaApplicable,
  selectedAreas,
  getCourseAreas,
  prereqPathEdges,
  onRemoveSemester,
  onInsertSemesterBetween,
  onAppendSemester,
  onToggleIntersemestral,
  onMarkSemesterComplete,
  semesterCompletionBlockers,
  semesterCreditWarnings,
  dragCreditOverflow,
  creditRejection,
  moveEmptySemesterLeft,
  moveEmptySemesterRight,
  renderSemesterCourses,
  indexes,
  courseStatuses,
  resolveChoiceForCourse,
  isPairableProfessionalElective,
  replacedByMap,
  resolveCourseDisplayNameByCode,
  isOldCurriculum,
  inverseHomologations,
  isScientificElectiveCode,
  isEngineeringElectiveCode,
  homologations,
  scienceElectiveNameByCode,
  engineeringElectiveNameByCode,
  curriculumConfig,
  theme,
  getCourseAccent,
  infoPanelCollapsed,
}: Readonly<SemesterColumnsGridProps>) {
  const rowRef = useRef<HTMLDivElement>(null)

  const renderDragOverlayCard = () => {
    if (!activeDragId) return null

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
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div ref={rowRef} className="relative flex min-w-max snap-x snap-mandatory touch-pan-x items-start px-1 pb-2">
        <AnimatePresence initial={false} mode="popLayout">
          {semesterOrder.map((semester, index) => {
            const semesterCoursesAll = laidOutCoursesBySemester[semester] ?? []
            const semesterCourses = semesterCoursesAll.filter(c => {
              if (!isAreaApplicable) return true
              const areas = getCourseAreas(c).map(a => resolveAreaAccentKey(a))
              if (!areas || areas.length === 0) return true
              return areas.some(k => selectedAreas.has(k))
            })
            const courseCodes = semesterCourses.map(course => course.code)
            const isComplete = semesterCourses.filter(countsForSemesterCompletion).every(course => completedCourses.has(course.code))
            const isCustom = !baseSemesters.includes(semester) && customSemesters.includes(semester)
            const isInter = Array.isArray(intersemestrals) && intersemestrals.includes(semester)
            const nextSemester = semesterOrder[index + 1]

            return (
              <motion.div
                key={semester}
                layout
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="flex flex-shrink-0 snap-start items-start overflow-visible"
              >
                <div className={`${isCustom ? 'w-[84vw] max-w-[320px] sm:w-[280px] sm:max-w-none' : 'w-[78vw] max-w-[300px] sm:w-[220px] sm:max-w-none'}`}>
                  <SemesterColumn
                    semester={semester}
                    credits={semesterCredits.get(semester) ?? 0}
                    totalCredits={semesterTotalCredits.get(semester) ?? 0}
                    courseCodes={courseCodes}
                    hasCourses={semesterCourses.length > 0}
                    isCustom={isCustom}
                    onRemoveSemester={onRemoveSemester}
                    isIntersemestral={isInter}
                    onToggleIntersemestral={onToggleIntersemestral}
                    label={displayLabelBySemester.get(semester)}
                    onMarkSemesterComplete={onMarkSemesterComplete}
                    isComplete={isComplete}
                    completionBlockers={semesterCompletionBlockers?.get(semester)}
                    creditWarning={semesterCreditWarnings?.get(semester)}
                    dragOverflow={dragCreditOverflow?.get(semester)}
                    rejectionKey={creditRejection?.items.some(item => item.semester === semester) ? creditRejection.id : undefined}
                    theme={theme}
                    onMoveLeft={isCustom ? moveEmptySemesterLeft : undefined}
                    onMoveRight={isCustom ? moveEmptySemesterRight : undefined}
                  >
                    {renderSemesterCourses(semesterCourses)}
                  </SemesterColumn>
                </div>

                {nextSemester !== undefined && (
                  <SemesterInsertGap
                    onInsert={() => onInsertSemesterBetween(semester, nextSemester)}
                  />
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>

        <SemesterInsertGap
          onInsert={onAppendSemester}
          title="Añadir semestre al final"
          dataTour="tour-add-semester"
        />

        {prereqPathEdges.length > 0 && <PrereqPathOverlay rowRef={rowRef} edges={prereqPathEdges} />}
      </div>

      <DragOverlay dropAnimation={null}>
        {renderDragOverlayCard()}
      </DragOverlay>
    </DndContext>
  )
}

/**
 * Zona angosta entre dos columnas de semestre. Oculta por defecto (solo un separador fino);
 * al pasar el mouse se ensancha y revela un boton "+" para insertar un semestre nuevo justo
 * ahi. Puramente CSS (sin framer-motion) para que el boton exista siempre en el DOM y sea
 * testeable sin simular :hover; framer-motion solo anima el reacomodo de las columnas.
 */
function SemesterInsertGap({
  onInsert,
  title = 'Insertar semestre aquí',
  dataTour,
}: Readonly<{ onInsert: () => void; title?: string; dataTour?: string }>) {
  return (
    <div className="group relative flex w-3 flex-shrink-0 items-start justify-center self-stretch transition-all duration-200 ease-out hover:w-10">
      <button
        type="button"
        onClick={onInsert}
        title={title}
        aria-label={title}
        data-tour={dataTour}
        className="mt-1 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border border-emerald-500 bg-emerald-500 text-sm font-bold text-white opacity-0 shadow-sm transition-opacity duration-200 ease-out group-hover:opacity-100"
      >
        +
      </button>
    </div>
  )
}