'use client'

import { motion } from 'framer-motion'
import type { Course } from '@/lib/types'
import type { MoveValidationResult } from '@/lib/hooks/useCourseDragAndDrop'

export type MoveCourseSheetProps = {
  course: Course
  currentSemester?: number
  semesterOrder: number[]
  displayLabelBySemester: Map<number, string | undefined>
  semesterCredits: Map<number, number>
  semesterTotalCredits: Map<number, number>
  intersemestrals: number[]
  canMoveCourse: (course: Course, targetSemester: number) => MoveValidationResult
  // Si mover aqui pasaria el maximo de creditos del semestre: { total, max }.
  getCreditOverflow?: (course: Course, targetSemester: number) => { total: number; max: number } | null
  resolveCourseDisplayNameByCode: (code?: string) => string | undefined
  onConfirmMove: (targetSemester: number) => void
  onClose: () => void
  theme: 'light' | 'dark'
}

export default function MoveCourseSheet({
  course,
  currentSemester,
  semesterOrder,
  displayLabelBySemester,
  semesterCredits,
  semesterTotalCredits,
  intersemestrals,
  canMoveCourse,
  getCreditOverflow,
  resolveCourseDisplayNameByCode,
  onConfirmMove,
  onClose,
  theme,
}: Readonly<MoveCourseSheetProps>) {
  const isDark = theme === 'dark'
  const targets = semesterOrder.filter(semester => semester !== currentSemester)

  const formatBlockers = (codes: string[]) => codes
    .map(code => resolveCourseDisplayNameByCode(code) ?? code)
    .join(', ')

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden" onClick={onClose} />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] lg:hidden ${
          isDark ? 'border-slate-800 bg-slate-950/95 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`mx-auto mb-2 h-1 w-10 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`text-[11px] uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Mover materia
            </p>
            <h3 className="truncate text-sm font-bold leading-tight">{course.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-md px-2 py-1 text-[11px] font-semibold ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}
          >
            Cerrar
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          {targets.map(semester => {
            const prereqValidation = canMoveCourse(course, semester)
            const overflow = getCreditOverflow?.(course, semester) ?? null
            const validation = { ...prereqValidation, allowed: prereqValidation.allowed && !overflow }
            const label = displayLabelBySemester.get(semester) ?? (intersemestrals.includes(semester) ? 'Intersemestral' : `Semestre ${semester}`)
            const credits = semesterCredits.get(semester) ?? 0
            const total = semesterTotalCredits.get(semester) ?? 0
            const reason = !validation.allowed
              ? [
                overflow ? `Semestre lleno: quedaría con ${overflow.total} de ${overflow.max} créditos máximos` : null,
                validation.prereqBlockers.length ? `Debe ir después de: ${formatBlockers(validation.prereqBlockers)}` : null,
                validation.coreqBlockers.length ? `Debe ir con: ${formatBlockers(validation.coreqBlockers)}` : null,
              ].filter(Boolean).join(' · ')
              : null

            return (
              <button
                key={semester}
                type="button"
                disabled={!validation.allowed}
                onClick={() => onConfirmMove(semester)}
                className={`min-h-[44px] w-full rounded-lg border px-3 py-2 text-left transition ${
                  validation.allowed
                    ? (isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800' : 'border-slate-200 bg-slate-50 hover:bg-slate-100')
                    : (isDark ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 opacity-60' : 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60')
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{label}</span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {credits}/{total} créditos
                  </span>
                </div>
                {reason && (
                  <p className={`mt-1 text-[11px] ${isDark ? 'text-rose-300' : 'text-rose-600'}`}>
                    {reason}
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </motion.div>
    </>
  )
}
