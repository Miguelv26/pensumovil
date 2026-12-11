'use client'

import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Course, Indexes, CourseStatus } from '@/lib/types'
import type { CourseAccent } from '@/lib/courseAccents'
import { bandStyle } from '@/lib/catalogDisplay'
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
  // "Una de las dos": codigo de la pareja ya aprobada.
  alternativeTakenBy?: string
  // Contenido adicional bajo el encabezado (p. ej. controles de la transicion 2026-20).
  extraContent?: ReactNode
  // Facultad y carrera, para las reglas de que cursos sirven en cada casilla de electiva.
  faculty?: string
  career?: string
  // Dentro del panel lateral (pestaña Detalle): sin borde propio y con el boton fijo abajo.
  embedded?: boolean
}

// ── Sub-bloque: badge de estado ───────────────────────────────────────────────

function statusText(status: CourseStatus): string {
  if (status === 'completed') return 'Ya la viste'
  if (status === 'locked') return 'Te falta un prerrequisito'
  if (status === 'incomplete-electiva') return 'Falta escoger la materia'
  return 'La puedes ver'
}

/** Cinta de la tarjeta del detalle: el color del area, o gris si falta un prerrequisito. */
function bandStyleFor(code: string, status: CourseStatus, getCourseAccent: (code: string) => CourseAccent): CSSProperties {
  if (status === 'locked') return { '--m-color': 'var(--m-gris-cinta)', '--m-cinta-texto': '#fff' } as CSSProperties
  const color = getCourseAccent(code).border
  return (/^#[0-9a-f]{6}$/i.test(color) ? bandStyle(color) : { '--m-color': color }) as CSSProperties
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
  emptyText,
}: {
  codes: string[]
  label: string
  getCourseAccent: (code: string) => CourseAccent
  indexes: Indexes
  theme: 'dark' | 'light'
  codeSize?: string
  badgeSize?: string
  emptyText?: string
}) {
  return (
    <div>
      <p className="m-subtitulo">{label}</p>
      {codes.length ? (
        <ul className="m-mini-lista">
          {codes.map(code => {
            const color = getCourseAccent(code).border
            const style = (/^#[0-9a-f]{6}$/i.test(color) ? bandStyle(color) : { '--m-color': color }) as CSSProperties
            return (
              <li key={code} className="m-tarjeta m-mini" style={style}>
                <span className="m-cinta" style={{ fontSize: badgeSize }}>{code}</span>
                <span className="m-cuerpo" style={{ fontSize: codeSize }}>{indexes.courseMap.get(code)?.name ?? code}</span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p style={{ color: 'var(--m-suave)' }}>{emptyText ?? `Sin ${label.toLowerCase()}.`}</p>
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
    completedCourses, indexes, theme, onToggleCourse, onClose, onRequestMove, getCourseAccent, selectedCourseAreas,
    isOldCurriculum, selectedCourseHomologationCandidates, homologations, onDetailHomologationToggle,
    isScientificElectiveCode, scienceElectiveSemesters, scienceElectivesSemester, onScienceElectiveToggle,
    isEngineeringElectiveCode, engineeringElectiveSemesters, engineeringElectivesSemester, onEngineeringElectiveToggle,
  } = props
  const prereqs = selectedCourse?.prereq ?? []
  const coreqs  = selectedCourse?.coreq  ?? []
  const isCompleted = Boolean(selectedCourse && completedCourses.has(selectedCourse.code))

  if (!selectedCourse) return null

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={onClose} />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        role="dialog"
        aria-label={`Detalle de ${selectedCourse.code}`}
        className="m-hoja m-detalle fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto p-4 pb-[calc(env(safe-area-inset-bottom)+14px)] lg:hidden"
        onClick={(e) => e.stopPropagation()}
      >
      <div className="m-agarre" />
      <div className="m-detalle-cab">
        <div className="m-tarjeta m-detalle-tarjeta" style={bandStyleFor(selectedCourse.code, selectedCourseStatus, getCourseAccent)}>
          <span className="m-cinta">{selectedCourse.code}<small>{selectedCourse.credits} cr</small></span>
          <span className="m-cuerpo"><b>{selectedCourse.name}</b></span>
        </div>
        <button type="button" onClick={onClose} className="m-barra-icono" aria-label="Cerrar detalle">×</button>
      </div>
      <dl className="m-datos">
        <dt>Estado</dt><dd>{props.alternativeTakenBy && selectedCourseStatus !== 'completed' ? `No es necesaria: ya viste ${props.alternativeTakenBy}. Si la ves, cuenta como CLE o electiva.` : statusText(selectedCourseStatus)}</dd>
        <dt>Pide</dt><dd>{prereqs.length ? prereqs.join(', ') : 'Nada'}</dd>
        {coreqs.length > 0 && (<><dt>Junto con</dt><dd>{coreqs.join(', ')}</dd></>)}
        <dt>Área</dt><dd>{selectedCourseAreas.length ? selectedCourseAreas.join(', ') : 'Sin área'}</dd>
      </dl>
      <button type="button" disabled={!selectedCanToggle} onClick={() => onToggleCourse(selectedCourse)} className="m-boton m-boton-ancho">
        {isCompleted ? 'Desmarcar' : 'Marcar como aprobada'}
      </button>
      {onRequestMove && (
        <button type="button" onClick={() => onRequestMove(selectedCourse)} className="m-enlace">
          Mover a otro semestre
        </button>
      )}

      <EditFormSlot course={selectedCourse} theme={theme} className="mb-3" />
      {props.extraContent && <div className="mb-3">{props.extraContent}</div>}

      <div className="mt-4" />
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
      className={props.embedded ? 'm-detalle flex min-h-full flex-col' : 'm-detalle m-panel hidden rounded-2xl p-4 lg:flex lg:flex-col'}
    >
      {/* Encabezado: la materia como tarjeta de la malla */}
      <div className="m-detalle-cab">
        {selectedCourse ? (
          <div className="m-tarjeta m-detalle-tarjeta" style={bandStyleFor(selectedCourse.code, selectedCourseStatus, getCourseAccent)}>
            <span className="m-cinta">{selectedCourse.code}<small>{selectedCourse.credits} cr</small></span>
            <span className="m-cuerpo"><b>{selectedCourse.name}</b></span>
          </div>
        ) : (
          <p className="m-detalle-vacio">Sin materia seleccionada</p>
        )}
        {/* Dentro del panel lateral ya hay un × para cerrarlo: aqui no se repite. */}
        {!props.embedded && (
          <button type="button" onClick={onClose} className="course-detail-close m-barra-icono" aria-label="Cerrar detalle" title="Cerrar detalle">×</button>
        )}
      </div>

      {selectedCourse && (
        <>
          <dl className="m-datos">
            <dt>Estado</dt><dd>{props.alternativeTakenBy && selectedCourseStatus !== 'completed' ? `No es necesaria: ya viste ${props.alternativeTakenBy}. Si la ves, cuenta como CLE o electiva.` : statusText(selectedCourseStatus)}</dd>
            <dt>Área</dt><dd>{selectedCourseAreas.length ? selectedCourseAreas.join(', ') : 'Sin área'}</dd>
          </dl>
          <button
            type="button"
            disabled={!selectedCanToggle}
            onClick={() => onToggleCourse(selectedCourse)}
            className="m-boton m-boton-ancho"
          >
            {isCompleted ? 'Desmarcar' : 'Marcar como aprobada'}
          </button>
          {props.onRequestMove && (
            <button type="button" className="m-enlace" onClick={() => props.onRequestMove?.(selectedCourse)}>
              Mover a otro semestre
            </button>
          )}
        </>
      )}

      <EditFormSlot course={selectedCourse} theme={theme} className="mt-4" />
      {props.extraContent && <div className="mt-4">{props.extraContent}</div>}

      {/* Body */}
      <div className="mt-5 space-y-4 text-sm">
        <ReqList
          codes={prereqs}
          label="Pide"
          emptyText="No pide ninguna materia."
          getCourseAccent={getCourseAccent}
          indexes={indexes}
          theme={theme}
          codeSize="13px"
          badgeSize="11px"
        />

        <ReqList
          codes={selectedCourse ? (indexes.dependentsMap.get(selectedCourse.code) ?? []) : []}
          label="Abre"
          emptyText="No abre otras materias."
          getCourseAccent={getCourseAccent}
          indexes={indexes}
          theme={theme}
          codeSize="13px"
          badgeSize="11px"
        />

        {coreqs.length > 0 && (
          <ReqList
            codes={coreqs}
            label="Se ve junto con"
            getCourseAccent={getCourseAccent}
            indexes={indexes}
            theme={theme}
            codeSize="13px"
            badgeSize="11px"
          />
        )}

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

        <div>
          <p className="m-subtitulo">Descripción</p>
          <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--m-suave)' }}>{descriptionText}</p>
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

    </aside>
  )
}