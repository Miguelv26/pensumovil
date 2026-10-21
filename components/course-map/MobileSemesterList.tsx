'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useRejectionShake } from '@/lib/hooks/useRejectionShake'
import type { CreditLimitRejection } from './CreditLimitToast'
import { resolveAreaAccentKey } from '@/lib/courseAccents'
import type { Course } from '@/lib/types'
import { semesterCompleteTitle } from '@/components/SemesterColumn'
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
  theme: 'light' | 'dark'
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
  theme,
}: Readonly<MobileSemesterListProps>) {
  const isDark = theme === 'dark'

  return (
    <div className={`space-y-4 ${className}`}>
      {semesterOrder.map(semester => {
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
        const label = displayLabelBySemester.get(semester) ?? (isInter ? 'Intersemestral' : `Semestre ${semester}`)

        return (
          <ShakeSection
            key={semester}
            rejectionKey={creditRejection?.items.some(item => item.semester === semester) ? creditRejection.id : undefined}
            className={`rounded-2xl border ${isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}
          >
            <div className={`flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b px-3 py-2 ${
              isInter
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                : 'bg-gradient-to-r from-indigo-600 to-blue-600'
            } ${isDark ? 'border-slate-800' : 'border-slate-200'}`}
            >
              <button
                type="button"
                onClick={() => onToggleIntersemestral(semester)}
                className="text-xs font-bold uppercase tracking-wide text-white underline decoration-dotted underline-offset-2"
                title={isInter ? 'Quitar intersemestral' : 'Marcar como intersemestral'}
              >
                {label}
              </button>

              <div className="flex items-center gap-1.5">
                <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold ${isInter ? 'bg-emerald-700/40 text-emerald-100' : 'bg-indigo-700/40 text-indigo-100'}`}>
                  {semesterCredits.get(semester) ?? 0}/{semesterTotalCredits.get(semester) ?? 0} créditos
                </span>

                {isCustom && (
                  <>
                    <button
                      type="button"
                      onClick={() => moveEmptySemesterLeft(semester)}
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/15 text-white"
                      title="Mover semestre a la izquierda"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      onClick={() => moveEmptySemesterRight(semester)}
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/15 text-white"
                      title="Mover semestre a la derecha"
                    >
                      ▶
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSemester(semester)}
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-red-500/80 text-white"
                      title="Eliminar este semestre"
                    >
                      ✕
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => onMarkSemesterComplete(semester)}
                  data-tour="tour-semester-complete"
                  disabled={!isComplete && blockers.length > 0}
                  aria-label="Marcar semestre completo"
                  className={`flex h-6 w-6 items-center justify-center rounded-md border-2 ${
                    isComplete
                      ? 'border-green-400 bg-green-400 text-white'
                      : blockers.length > 0
                        ? 'cursor-not-allowed border-white/30 text-transparent opacity-50'
                        : 'border-white/60 text-transparent'
                  }`}
                  title={semesterCompleteTitle(isComplete, blockers)}
                >
                  {/* Solo se pinta si esta completo: en tema oscuro una regla global pisaba text-transparent. */}
                  {isComplete ? '✓' : null}
                </button>
              </div>
            </div>

            <div className="space-y-2 p-2">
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
        )
      })}

      <button
        type="button"
        onClick={onAppendSemester}
        data-tour="tour-add-semester"
        className={`w-full rounded-xl border border-dashed py-3 text-sm font-semibold ${
          isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-600'
        }`}
      >
        + Añadir semestre
      </button>
    </div>
  )
}

/** Seccion de semestre que se sacude y se resalta en rojo cuando un movimiento la pasaria del maximo. */
function ShakeSection({ rejectionKey, className, children }: { rejectionKey?: number; className: string; children: ReactNode }) {
  const controls = useRejectionShake(rejectionKey)
  return (
    <motion.section animate={controls} className={`${className} ${rejectionKey ? 'ring-2 ring-rose-400/80' : ''}`}>
      {children}
    </motion.section>
  )
}
