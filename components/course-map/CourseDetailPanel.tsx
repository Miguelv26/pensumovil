'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Course, Indexes, CourseStatus } from '@/lib/types'
import type { CourseAccent } from '@/lib/courseAccents'
import ElectiveSelectorPanel from './ElectiveSelectorPanel'
import CourseEditForm from './CourseEditForm'
import { OfficialPrerequisiteRule } from './OfficialPrerequisiteRule'
import { CourseEquivalencesInfo } from './CourseEquivalencesInfo'
import { ElectiveSlotRuleInfo } from './ElectiveSlotRuleInfo'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type ElectiveSemesterGroup = {
  semester: string
  candidates: Array<{ code: string; name: string }>
}

type HomologationCandidate = {
  code: string
  name: string
  credits: number
}

export type CourseDetailPanelProps = {
  // Curso y estado
  selectedCourse: Course | null
  selectedCourseStatus: CourseStatus
  selectedCanToggle: boolean
  selectedCourseAreas: string[]
  completedCourses: Set<string>

  // Navegación / mapa
  indexes: Indexes
  getCourseAccent: (code: string) => CourseAccent

  // Homologación desde plan nuevo (solo pensum antiguo)
  isOldCurriculum: boolean
  selectedCourseHomologationCandidates: HomologationCandidate[]
  homologations: Map<string, string>
  onDetailHomologationToggle: (newCourseCode: string) => void

  // Electivas científicas
  isScientificElectiveCode: (code: string) => boolean
  scienceElectiveSemesters: ElectiveSemesterGroup[]
  scienceElectivesSemester: string | null
  onScienceElectiveToggle: (sourceCourseCode: string) => void

  // Electivas de ingeniería
  isEngineeringElectiveCode: (code: string) => boolean
  engineeringElectiveSemesters: ElectiveSemesterGroup[]
  engineeringElectivesSemester: string | null
  onEngineeringElectiveToggle: (sourceCourseCode: string) => void

  // UI
  theme: 'dark' | 'light'
  onToggleCourse: (course: Course) => void
  onClose: () => void
  onRequestMove?: (course: Course) => void
  // Contenido adicional bajo el encabezado (p. ej. controles de la transicion 2026-20).
  extraContent?: ReactNode
  // Facultad y carrera, para las reglas de que cursos sirven en cada casilla de electiva.
  faculty?: string
  career?: string
  // Dentro del panel lateral (pestaña Detalle): sin borde propio y con el boton fijo abajo.
  embedded?: boolean
}

// ── Sub-bloque: badge de estado ───────────────────────────────────────────────

function StatusBadge({ status, theme }: { status: CourseStatus; theme: 'dark' | 'light' }) {
  const label =
    status === 'completed' ? 'Completada' :
    status === 'unlocked'  ? 'Disponible' :
    'Bloqueada'

  const colorClass =
    status === 'completed'
      ? (theme === 'dark' ? 'bg-emerald-900/40 text-emerald-200' : 'bg-emerald-100 text-emerald-700')
      : status === 'unlocked'
        ? (theme === 'dark' ? 'bg-sky-900/40 text-sky-200' : 'bg-sky-100 text-sky-700')
        : (theme === 'dark' ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-600')

  return (
    <span className={`rounded px-2 py-1 text-[11px] font-semibold ${colorClass}`}>
      {label}
    </span>
  )
}

// ── Sub-bloque: lista de prereq/coreq con accent ──────────────────────────────

function ReqList({
  codes,
  label,
  getCourseAccent,
  indexes,
  theme,
  codeSize = '13px',
  badgeSize = '11px',
}: {
  codes: string[]
  label: string
  getCourseAccent: (code: string) => CourseAccent
  indexes: Indexes
  theme: 'dark' | 'light'
  codeSize?: string
  badgeSize?: string
}) {
  const isDark = theme === 'dark'
  return (
    <div>
      <p className={`mb-1 text-xs uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        {label}
      </p>
      {codes.length ? (
        <ul className="space-y-1">
          {codes.map(code => (
            <li
              key={code}
              className={`rounded border border-l-4 px-2 py-1.5 ${isDark ? 'border-slate-700 bg-slate-800/90 text-slate-100' : 'border-slate-300 bg-slate-100 text-slate-800'}`}
              style={{ borderLeftColor: getCourseAccent(code).border }}
            >
              <div className="flex items-start justify-between gap-2">
                <span style={{ fontSize: codeSize }} className="leading-tight">
                  {indexes.courseMap.get(code)?.name ?? code}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-semibold uppercase ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
                  style={{
                    fontSize: badgeSize,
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
        <p className={isDark ? 'text-slate-300' : 'text-slate-600'}>
          Sin {label.toLowerCase()}.
        </p>
      )}
    </div>
  )
}

// ── Sub-bloque: candidatos de homologación (pensum antiguo) ───────────────────

function HomologationCandidates({
  candidates,
  homologations,
  selectedCourseCode,
  onToggle,
  theme,
}: {
  candidates: HomologationCandidate[]
  homologations: Map<string, string>
  selectedCourseCode: string
  onToggle: (newCode: string) => void
  theme: 'dark' | 'light'
}) {
  const isDark = theme === 'dark'
  return (
    <div>
      <p className={`mb-2 text-xs uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        Homologación desde plan nuevo
      </p>
      <div className="space-y-2">
        {candidates.map(candidate => {
          const isMappedToSelected = homologations.get(candidate.code) === selectedCourseCode
          return (
            <div
              key={candidate.code}
              className={`rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold leading-tight">{candidate.name}</p>
                <span className={`rounded px-1.5 py-0.5 text-[10px] ${isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'}`}>
                  {candidate.code}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {candidate.credits} créditos
                </span>
                <button
                  type="button"
                  onClick={() => onToggle(candidate.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    isMappedToSelected
                      ? (isDark ? 'bg-indigo-900/40 text-indigo-200 hover:bg-indigo-900/60' : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200')
                      : (isDark ? 'bg-blue-700 text-white hover:bg-blue-600' : 'bg-blue-600 text-white hover:bg-blue-700')
                  }`}
                >
                  {isMappedToSelected ? 'Quitar homologación' : 'Homologar con esta'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Panel móvil (inline, visible < lg) ───────────────────────────────────────
// Usar en CourseMap justo antes de </section>, guardado con:
//   {selectedCourse && !infoPanelCollapsed && <CourseDetailMobilePanel ... />}

// ── Sub-bloque: formulario de edicion (solo en modo "Editar pensum") ───────────

function EditFormSlot({ course, theme, className }: { course: Course | null; theme: 'dark' | 'light'; className?: string }) {
  const editsContext = useCurriculumEditsContext()
  if (!course || !editsContext?.isEditing) return null
  return (
    <div className={className}>
      <CourseEditForm key={course.code} course={course} theme={theme} />
    </div>
  )
}

export function CourseDetailMobilePanel(props: Readonly<CourseDetailPanelProps>) {
  const {
    selectedCourse, selectedCourseStatus, selectedCanToggle,
    completedCourses, indexes, theme, onToggleCourse, onClose, onRequestMove,
    isOldCurriculum, selectedCourseHomologationCandidates, homologations, onDetailHomologationToggle,
    isScientificElectiveCode, scienceElectiveSemesters, scienceElectivesSemester, onScienceElectiveToggle,
    isEngineeringElectiveCode, engineeringElectiveSemesters, engineeringElectivesSemester, onEngineeringElectiveToggle,
  } = props
  const isDark = theme === 'dark'
  const prereqs = selectedCourse?.prereq ?? []
  const coreqs  = selectedCourse?.coreq  ?? []
  const isCompleted = Boolean(selectedCourse && completedCourses.has(selectedCourse.code))

  if (!selectedCourse) return null

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden" onClick={onClose} />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] lg:hidden ${isDark ? 'border-slate-800 bg-slate-950/95 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}
        onClick={(e) => e.stopPropagation()}
      >
      <div className={`mx-auto mb-2 h-1 w-10 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`text-[11px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Detalle de materia
          </p>
          <h3 className="truncate text-sm font-bold leading-tight sm:text-base">
            {selectedCourse.name}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <StatusBadge status={selectedCourseStatus} theme={theme} />
          <button
            type="button"
            onClick={onClose}
            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Cerrar
          </button>
        </div>
      </div>

      <EditFormSlot course={selectedCourse} theme={theme} className="mb-3" />
      {props.extraContent && <div className="mb-3">{props.extraContent}</div>}

      <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
        <span className={`rounded px-2 py-0.5 font-semibold ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
          {selectedCourse.code}
        </span>
        <span className={`rounded px-2 py-0.5 ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
          {selectedCourse.credits} créditos
        </span>
      </div>

      <div className="grid gap-2 text-xs sm:grid-cols-2">
        <div className={`rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
          <p className={`mb-1 text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Prerrequisitos
          </p>
          <p className="line-clamp-3 leading-relaxed">
            {prereqs.length
              ? prereqs.map(code => indexes.courseMap.get(code)?.name ?? code).join(', ')
              : 'Ninguno'}
          </p>
        </div>
        <div className={`rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
          <p className={`mb-1 text-[11px] font-semibold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Correquisitos
          </p>
          <p className="line-clamp-3 leading-relaxed">
            {coreqs.length
              ? coreqs.map(code => indexes.courseMap.get(code)?.name ?? code).join(', ')
              : 'Ninguno'}
          </p>
        </div>
      </div>

      <OfficialPrerequisiteRule
        className="mt-2"
        course={selectedCourse}
        status={selectedCourseStatus}
        completedCourses={completedCourses}
        indexes={indexes}
        theme={theme}
      />
      <CourseEquivalencesInfo className="mt-2" course={selectedCourse} theme={theme} />
      {!isScientificElectiveCode(selectedCourse.code) && !isEngineeringElectiveCode(selectedCourse.code) && (
        <ElectiveSlotRuleInfo className="mt-2" course={selectedCourse} faculty={props.faculty} career={props.career} theme={theme} />
      )}

      {isScientificElectiveCode(selectedCourse.code) && (
        <div className="mt-3">
          <ElectiveSelectorPanel
            kind="science"
            semesters={scienceElectiveSemesters}
            defaultOpenSemester={scienceElectivesSemester}
            homologations={homologations}
            selectedCourseCode={selectedCourse.code}
            isElectiveCode={isScientificElectiveCode}
            onToggle={onScienceElectiveToggle}
            theme={theme}
          />
        </div>
      )}

      {isEngineeringElectiveCode(selectedCourse.code) && (
        <div className="mt-3">
          <ElectiveSelectorPanel
            kind="engineering"
            semesters={engineeringElectiveSemesters}
            defaultOpenSemester={engineeringElectivesSemester}
            homologations={homologations}
            selectedCourseCode={selectedCourse.code}
            isElectiveCode={isEngineeringElectiveCode}
            onToggle={onEngineeringElectiveToggle}
            theme={theme}
          />
        </div>
      )}

      {isOldCurriculum && selectedCourseHomologationCandidates.length > 0 && (
        <div className="mt-3">
          <HomologationCandidates
            candidates={selectedCourseHomologationCandidates}
            homologations={homologations}
            selectedCourseCode={selectedCourse.code}
            onToggle={onDetailHomologationToggle}
            theme={theme}
          />
        </div>
      )}

      {onRequestMove && (
        <button
          type="button"
          onClick={() => onRequestMove(selectedCourse)}
          className={`mt-3 w-full rounded-lg border px-3 py-2 text-sm font-semibold transition ${
            isDark ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800' : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          ⇄ Mover a otro semestre
        </button>
      )}

      <button
        type="button"
        disabled={!selectedCanToggle}
        onClick={() => onToggleCourse(selectedCourse)}
        className={`mt-3 w-full rounded-lg px-3 py-2 text-sm font-semibold transition ${
          selectedCanToggle
            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
            : (isDark ? 'cursor-not-allowed bg-slate-800 text-slate-300' : 'cursor-not-allowed bg-slate-300 text-black')
        }`}
      >
        {isCompleted ? 'Marcar como pendiente' : 'Marcar completada'}
      </button>
      </motion.div>
    </>
  )
}

// ── Panel desktop (aside, visible ≥ lg) ─────────────────────────────────────
// Usar en CourseMap justo después de </section>, guardado con:
//   {!infoPanelCollapsed && <CourseDetailDesktopPanel ... />}

export function CourseDetailDesktopPanel(props: Readonly<CourseDetailPanelProps>) {
  const {
    selectedCourse, selectedCourseStatus, selectedCanToggle,
    selectedCourseAreas, completedCourses, indexes, getCourseAccent,
    isOldCurriculum, selectedCourseHomologationCandidates, homologations,
    onDetailHomologationToggle,
    isScientificElectiveCode, scienceElectiveSemesters, scienceElectivesSemester, onScienceElectiveToggle,
    isEngineeringElectiveCode, engineeringElectiveSemesters, engineeringElectivesSemester, onEngineeringElectiveToggle,
    theme, onToggleCourse, onClose,
  } = props
  const isDark = theme === 'dark'
  const isCompleted = Boolean(selectedCourse && completedCourses.has(selectedCourse.code))
  const prereqs = selectedCourse?.prereq ?? []
  const coreqs  = selectedCourse?.coreq  ?? []

  const descriptionText =
    selectedCourse?.description?.trim().length
      ? selectedCourse.description
      : selectedCourseAreas.length
        ? `Áreas relacionadas: ${selectedCourseAreas.join(', ')}.`
        : 'No hay descripción adicional disponible para esta materia.'

  return (
    <aside
      data-course-detail-panel="true"
      className={props.embedded
        ? 'flex min-h-full flex-col'
        : `hidden rounded-2xl border p-4 lg:flex lg:flex-col ${isDark ? 'border-slate-800 bg-slate-900/85 text-slate-100' : 'border-slate-300 bg-white text-slate-900'}`}
    >
      {/* Header */}
      <div className="space-y-2 border-b pb-3">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-[13px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Detalle de materia
          </p>
          <button
            type="button"
            onClick={onClose}
            className={`course-detail-close rounded-md px-2 py-1 text-xs font-semibold transition ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Cerrar
          </button>
        </div>
        <h3 className={`${props.embedded ? 'text-xl' : 'text-2xl'} font-bold leading-tight`}>
          {selectedCourse?.name ?? 'Sin materia seleccionada'}
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {selectedCourse && (
            <span className={`rounded px-2 py-1 ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
              {selectedCourse.code}
            </span>
          )}
          <StatusBadge status={selectedCourseStatus} theme={theme} />
        </div>
      </div>

      <EditFormSlot course={selectedCourse} theme={theme} className="mt-4" />
      {props.extraContent && <div className="mt-4">{props.extraContent}</div>}

      {/* Body */}
      <div className="mt-4 space-y-4 text-sm">
        <ReqList
          codes={prereqs}
          label="Prerrequisitos"
          getCourseAccent={getCourseAccent}
          indexes={indexes}
          theme={theme}
          codeSize="13px"
          badgeSize="11px"
        />

        <ReqList
          codes={coreqs}
          label="Correquisitos"
          getCourseAccent={getCourseAccent}
          indexes={indexes}
          theme={theme}
          codeSize="12px"
          badgeSize="10px"
        />

        {selectedCourse && (
          <OfficialPrerequisiteRule
            course={selectedCourse}
            status={selectedCourseStatus}
            completedCourses={completedCourses}
            indexes={indexes}
            theme={theme}
          />
        )}
        {selectedCourse && <CourseEquivalencesInfo course={selectedCourse} theme={theme} />}
        {selectedCourse && !isScientificElectiveCode(selectedCourse.code) && !isEngineeringElectiveCode(selectedCourse.code) && (
          <ElectiveSlotRuleInfo course={selectedCourse} faculty={props.faculty} career={props.career} theme={theme} />
        )}

        <div className="grid grid-cols-2 gap-2">
          <div className={`rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}>
            <p className={`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Créditos</p>
            <p className="text-lg font-bold">{selectedCourse?.credits ?? 0}</p>
          </div>
          <div className={`rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-300 bg-slate-50'}`}>
            <p className={`text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Área</p>
            <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>
              {selectedCourseAreas.length
                ? ` ${selectedCourseAreas.join(', ')}.`
                : 'No hay descripción adicional disponible para esta materia.'}
            </p>
          </div>
        </div>

        <div>
          <p className={`mb-1 text-xs uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Descripción
          </p>
          <div className={`rounded-lg border p-3 min-h-[88px] ${isDark ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-700'}`}>
            <p className="text-[13px] leading-relaxed">{descriptionText}</p>
          </div>
        </div>

        {selectedCourse && isScientificElectiveCode(selectedCourse.code) && (
          <ElectiveSelectorPanel
            kind="science"
            semesters={scienceElectiveSemesters}
            defaultOpenSemester={scienceElectivesSemester}
            homologations={homologations}
            selectedCourseCode={selectedCourse.code}
            isElectiveCode={isScientificElectiveCode}
            onToggle={onScienceElectiveToggle}
            theme={theme}
          />
        )}

        {selectedCourse && isEngineeringElectiveCode(selectedCourse.code) && (
          <ElectiveSelectorPanel
            kind="engineering"
            semesters={engineeringElectiveSemesters}
            defaultOpenSemester={engineeringElectivesSemester}
            homologations={homologations}
            selectedCourseCode={selectedCourse.code}
            isElectiveCode={isEngineeringElectiveCode}
            onToggle={onEngineeringElectiveToggle}
            theme={theme}
          />
        )}

        {isOldCurriculum && selectedCourse && selectedCourseHomologationCandidates.length > 0 && (
          <HomologationCandidates
            candidates={selectedCourseHomologationCandidates}
            homologations={homologations}
            selectedCourseCode={selectedCourse.code}
            onToggle={onDetailHomologationToggle}
            theme={theme}
          />
        )}
      </div>

      {/* Footer */}
      <button
        type="button"
        disabled={!selectedCourse || !selectedCanToggle}
        onClick={() => { if (selectedCourse) onToggleCourse(selectedCourse) }}
        className={`mt-auto rounded-xl px-4 py-3 text-sm font-semibold transition ${props.embedded ? `sticky bottom-0 mt-4 shadow-[0_-8px_16px_-8px] ${isDark ? 'shadow-slate-950' : 'shadow-white'}` : ''} ${
          selectedCourse && selectedCanToggle
            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
            : (isDark ? 'bg-slate-800 text-slate-300 cursor-not-allowed' : 'bg-slate-300 text-black cursor-not-allowed')
        }`}
      >
        {isCompleted ? 'Marcar como pendiente' : 'Marcar completada'}
      </button>
    </aside>
  )
}