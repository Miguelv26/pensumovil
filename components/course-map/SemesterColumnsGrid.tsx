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

// Ancho minimo de cada semestre (columna + espacio para el "+" de insertar).
const COLUMN_MIN_WIDTH = 168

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
      {/* Columnas de al menos COLUMN_MIN_WIDTH que se reparten el ancho disponible: en pantallas
          anchas caben todos los semestres sin scroll; si no caben, la fila mide lo minimo y se
          desplaza horizontalmente. */}
      <div
        ref={rowRef}
        className="relative grid items-start px-1 pb-3"
        style={{
          gridTemplateColumns: `repeat(${semesterOrder.length}, minmax(${COLUMN_MIN_WIDTH}px, 1fr)) auto`,
          minWidth: semesterOrder.length * COLUMN_MIN_WIDTH + 40,
        }}
      >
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
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="flex min-w-0 items-start overflow-visible"
              >
                <div className="min-w-0 flex-1">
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

                {nextSemester !== undefined ? (
                  <SemesterInsertGap
                    onInsert={() => onInsertSemesterBetween(semester, nextSemester)}
                    theme={theme}
                  />
                ) : (
                  <div className="w-1.5 flex-shrink-0" aria-hidden="true" />
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>

        <SemesterInsertGap
          onInsert={onAppendSemester}
          title="Añadir semestre al final"
          dataTour="tour-add-semester"
          theme={theme}
          isAppend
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
 * Zona angosta entre dos columnas de semestre con un "+" para insertar un semestre nuevo justo
 * ahi. Se ve tenue siempre (para que se descubra) y se resalta al pasar el mouse o con el foco.
 * Puramente CSS: el boton existe siempre en el DOM y se puede probar sin simular :hover.
 */
function SemesterInsertGap({
  onInsert,
  title = 'Insertar semestre aquí',
  dataTour,
  theme,
  isAppend = false,
}: Readonly<{ onInsert: () => void; title?: string; dataTour?: string; theme: 'light' | 'dark'; isAppend?: boolean }>) {
  const isDark = theme === 'dark'
  return (
    <div className={`group relative flex flex-shrink-0 justify-center self-stretch ${isAppend ? 'w-9 pl-1' : 'w-3'}`}>
      {!isAppend && (
        <span
          className={`absolute inset-y-8 left-1/2 w-px -translate-x-1/2 border-l border-dashed opacity-0 transition-opacity group-hover:opacity-100 ${isDark ? 'border-indigo-400/50' : 'border-indigo-300'}`}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={onInsert}
        title={title}
        aria-label={title}
        data-tour={dataTour}
        className={`relative z-10 mt-1.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-dashed text-sm font-bold leading-none transition ${
          isAppend ? 'opacity-80' : 'opacity-35 group-hover:opacity-100 focus-visible:opacity-100'
        } ${
          isDark
            ? 'border-indigo-400/70 bg-slate-900 text-indigo-200 hover:border-solid hover:bg-indigo-600 hover:text-white'
            : 'border-indigo-300 bg-white text-indigo-600 hover:border-solid hover:border-indigo-600 hover:bg-indigo-600 hover:text-white'
        }`}
      >
        +
      </button>
    </div>
  )
}
