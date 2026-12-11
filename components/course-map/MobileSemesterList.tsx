'use client'

import { Fragment, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useRejectionShake } from '@/lib/hooks/useRejectionShake'
import type { CreditLimitRejection } from './CreditLimitToast'
import { resolveAreaAccentKey } from '@/lib/courseAccents'
import type { Course } from '@/lib/types'
import { semesterCompleteTitle } from '@/components/SemesterColumn'
import SemesterMenu, { buildSemesterMenuItems } from './SemesterMenu'
import { countsForSemesterCompletion, semesterCreditWarningText, type SemesterCreditWarning } from '@/lib/curriculumConfig'

export type MobileSemesterListProps = {
  className?: string
  semesterOrder: number[]
  laidOutCoursesBySemester: Record<number, Course[]>
  baseSemesters: number[]
  customSemesters: number[]
  intersemestrals: number[]
  semesterCredits: Map<number, number>
  semesterTotalCredits: Map<number, number>
  displayLabelBySemester: Map<number, string | undefined>
  completedCourses: Set<string>
  isAreaApplicable: boolean
  selectedAreas: Set<string>
  getCourseAreas: (course?: Course | null) => string[]
  renderSemesterCourseRows: (courses: Course[]) => ReactNode[]
  onToggleIntersemestral: (semester: number) => void
  onMarkSemesterComplete: (semester: number) => void
  semesterCompletionBlockers?: Map<number, string[]>
  semesterCreditWarnings?: Map<number, SemesterCreditWarning>
  creditRejection?: CreditLimitRejection | null
  onRemoveSemester: (semester: number) => void
  moveEmptySemesterLeft: (semester: number) => void
  moveEmptySemesterRight: (semester: number) => void
  onAppendSemester: () => void
  onInsertSemesterBetween?: (leftSemester: number, rightSemester: number) => void
  theme: 'light' | 'dark'
}

// "Semestre 3" -> "S3" para la barra de saltos; el resto (Intersemestral, nombres propios) se acorta.
function shortSemesterLabel(label: string): string {
  const match = label.match(/^Semestre\s+(\d+)$/i)
  if (match) return `S${match[1]}`
  return label.length > 8 ? `${label.slice(0, 7)}…` : label
}

export default function MobileSemesterList({
  className = '',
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
  renderSemesterCourseRows,
  onToggleIntersemestral,
  onMarkSemesterComplete,
  semesterCompletionBlockers,
  semesterCreditWarnings,
  creditRejection,
  onRemoveSemester,
  moveEmptySemesterLeft,
  moveEmptySemesterRight,
  onAppendSemester,
  onInsertSemesterBetween,
  theme,
}: Readonly<MobileSemesterListProps>) {
  const labelFor = (semester: number) =>
    displayLabelBySemester.get(semester) ?? (intersemestrals.includes(semester) ? 'Intersemestral' : `Semestre ${semester}`)

  return (
    <div className={className}>
      {/* Barra de saltos entre semestres: fija arriba mientras se desplaza la lista. */}
      <nav
        aria-label="Ir a un semestre"
        className="m-saltos sticky top-0 z-20 -mx-1.5 mb-2 flex gap-1.5 overflow-x-auto px-1.5 py-1.5"
      >
        {semesterOrder.map(semester => {
          const label = labelFor(semester)
          return (
            <a
              key={semester}
              href={`#mobile-semester-${semester}`}
              onClick={(event) => {
                event.preventDefault()
                document.getElementById(`mobile-semester-${semester}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              aria-label={`Ir a ${label}`}
              className="m-chip"
            >
              {shortSemesterLabel(label)}
            </a>
          )
        })}
      </nav>

      <div className="space-y-4">
      {semesterOrder.map((semester, index) => {
        const semesterCoursesAll = laidOutCoursesBySemester[semester] ?? []
        const semesterCourses = semesterCoursesAll.filter(c => {
          if (!isAreaApplicable) return true
          const areas = getCourseAreas(c).map(a => resolveAreaAccentKey(a))
          if (!areas || areas.length === 0) return true
          return areas.some(k => selectedAreas.has(k))
        })
        const countedCourses = semesterCourses.filter(countsForSemesterCompletion)
        const isComplete = countedCourses.length > 0 && countedCourses.every(course => completedCourses.has(course.code))
        const blockers = semesterCompletionBlockers?.get(semester) ?? []
        const creditWarning = semesterCreditWarnings?.get(semester)
        const isCustom = !baseSemesters.includes(semester) && customSemesters.includes(semester)
        const isInter = intersemestrals.includes(semester)
        const label = labelFor(semester)
        const nextSemester = semesterOrder[index + 1]
        const credits = semesterCredits.get(semester) ?? 0
        const totalCredits = semesterTotalCredits.get(semester) ?? 0

        return (
          <Fragment key={semester}>
          <ShakeSection
            id={`mobile-semester-${semester}`}
            rejectionKey={creditRejection?.items.some(item => item.semester === semester) ? creditRejection.id : undefined}
            className="m-sem-cel scroll-mt-12"
          >
            <div
              className="m-sem-cel-cab"
            >
              <div className="flex items-center gap-1.5">
                <span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">
                  {label}
                </span>
                <span className={`m-sem-cr ${creditWarning ? 'pasa' : ''}`}>
                  {credits} de {totalCredits} cr
                </span>
                <button
                  type="button"
                  onClick={() => onMarkSemesterComplete(semester)}
                  data-tour="tour-semester-complete"
                  disabled={!isComplete && blockers.length > 0}
                  aria-label="Marcar semestre completo"
                  aria-pressed={isComplete}
                  className={`m-sem-check ${isComplete ? 'si' : ''}`}
                  title={semesterCompleteTitle(isComplete, blockers)}
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                </button>
                <SemesterMenu
                  items={buildSemesterMenuItems({
                    semester,
                    isCustom,
                    isIntersemestral: isInter,
                    onToggleIntersemestral,
                    onMoveLeft: moveEmptySemesterLeft,
                    onMoveRight: moveEmptySemesterRight,
                    onRemoveSemester,
                  })}
                  semesterLabel={label}
                  theme={theme}
                  buttonClassName="h-8 w-8"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {creditWarning && (
                <p role="status" className="m-sem-nota">{semesterCreditWarningText(creditWarning)}</p>
              )}
              {semesterCourses.length > 0 ? (
                renderSemesterCourseRows(semesterCourses)
              ) : (
                <div className="m-sem-vacio">Sin materias</div>
              )}
            </div>
          </ShakeSection>
          {onInsertSemesterBetween && nextSemester !== undefined && (
            <button
              type="button"
              onClick={() => onInsertSemesterBetween(semester, nextSemester)}
              title="Insertar semestre aquí"
              className="m-enlace mt-0 text-[13px]"
            >
              <span aria-hidden="true">+</span> Agregar semestre aquí
            </button>
          )}
          </Fragment>
        )
      })}
      </div>

      <button
        type="button"
        onClick={onAppendSemester}
        data-tour="tour-add-semester"
        className="m-sem-vacio mt-4 w-full text-[14px] font-bold"
      >
        + Agregar semestre
      </button>
    </div>
  )
}

/** Seccion de semestre que se sacude y se resalta en rojo cuando un movimiento la pasaria del maximo. */
function ShakeSection({ id, rejectionKey, className, children }: { id?: string; rejectionKey?: number; className: string; children: ReactNode }) {
  const controls = useRejectionShake(rejectionKey)
  return (
    <motion.section id={id} animate={controls} className={`${className} ${rejectionKey ? 'ring-2 ring-rose-400/80' : ''}`}>
      {children}
    </motion.section>
  )
}
