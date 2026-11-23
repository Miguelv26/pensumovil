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
  const isDark = theme === 'dark'
  const labelFor = (semester: number) =>
    displayLabelBySemester.get(semester) ?? (intersemestrals.includes(semester) ? 'Intersemestral' : `Semestre ${semester}`)

  return (
    <div className={className}>
      {/* Barra de saltos entre semestres: fija arriba mientras se desplaza la lista. */}
      <nav
        aria-label="Ir a un semestre"
        className={`sticky top-0 z-20 -mx-1.5 mb-2 flex gap-1.5 overflow-x-auto px-1.5 py-1.5 ${isDark ? 'bg-slate-950/95' : 'bg-slate-100/95'}`}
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
              className={`flex-shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                intersemestrals.includes(semester)
                  ? (isDark ? 'border-emerald-700 bg-emerald-950/50 text-emerald-200' : 'border-emerald-300 bg-emerald-50 text-emerald-800')
                  : (isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-700')
              }`}
            >
              {shortSemesterLabel(label)}
            </a>
          )
        })}
      </nav>

      <div className="space-y-2">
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
        const progress = totalCredits > 0 ? Math.min(100, Math.round((credits / totalCredits) * 100)) : 0

        return (
          <Fragment key={semester}>
          <ShakeSection
            id={`mobile-semester-${semester}`}
            rejectionKey={creditRejection?.items.some(item => item.semester === semester) ? creditRejection.id : undefined}
            className={`scroll-mt-12 rounded-xl border ${isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}
          >
            <div
              className={`rounded-t-xl border-b border-t-[3px] px-2.5 pb-1.5 pt-1 ${isInter ? 'border-t-emerald-500' : 'border-t-indigo-500'} ${
                isDark
                  ? `border-b-slate-800 ${isInter ? 'bg-emerald-950/40' : 'bg-indigo-950/40'}`
                  : `border-b-slate-200 ${isInter ? 'bg-emerald-50' : 'bg-indigo-50/80'}`
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`min-w-0 flex-1 truncate text-sm font-bold ${isInter ? (isDark ? 'text-emerald-200' : 'text-emerald-800') : (isDark ? 'text-indigo-200' : 'text-indigo-800')}`}>
                  {label}
                </span>
                <span className={`whitespace-nowrap text-xs font-semibold tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {credits}/{totalCredits} cr
                </span>
                <button
                  type="button"
                  onClick={() => onMarkSemesterComplete(semester)}
                  data-tour="tour-semester-complete"
                  disabled={!isComplete && blockers.length > 0}
                  aria-label="Marcar semestre completo"
                  className={`flex h-6 w-6 items-center justify-center rounded-md border-2 text-xs font-bold ${
                    isComplete
                      ? 'border-green-500 bg-green-500 text-white'
                      : blockers.length > 0
                        ? `cursor-not-allowed opacity-40 ${isDark ? 'border-slate-500' : 'border-slate-300'}`
                        : 'border-slate-400'
                  }`}
                  title={semesterCompleteTitle(isComplete, blockers)}
                >
                  {/* Solo se pinta si esta completo: en tema oscuro una regla global pisaba text-transparent. */}
                  {isComplete ? '✓' : null}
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
              <div className={`mt-1 h-1 overflow-hidden rounded-full ${isDark ? 'bg-slate-700/70' : 'bg-slate-200'}`} aria-hidden="true">
                <div className="h-1 rounded-full bg-green-500" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="space-y-1.5 p-1.5">
              {creditWarning && (
                <p
                  role="status"
                  className={`flex items-start gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold leading-snug ${
                    isDark ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-900'
                  }`}
                >
                  <span aria-hidden="true">⚠</span>
                  <span>{semesterCreditWarningText(creditWarning)}</span>
                </p>
              )}
              {semesterCourses.length > 0 ? (
                renderSemesterCourseRows(semesterCourses)
              ) : (
                <div className={`rounded-lg border border-dashed py-4 text-center text-xs font-semibold ${isDark ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-500'}`}>
                  Sin materias
                </div>
              )}
            </div>
          </ShakeSection>
          {onInsertSemesterBetween && nextSemester !== undefined && (
            <button
              type="button"
              onClick={() => onInsertSemesterBetween(semester, nextSemester)}
              title="Insertar semestre aquí"
              className={`flex w-full items-center justify-center gap-1.5 py-0.5 text-[11px] font-semibold ${isDark ? 'text-indigo-300/70' : 'text-indigo-500/80'}`}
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
        className={`mt-2 w-full rounded-xl border border-dashed py-3 text-sm font-semibold ${
          isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-600'
        }`}
      >
        + Añadir semestre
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
