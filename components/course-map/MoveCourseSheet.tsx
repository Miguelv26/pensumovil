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
  const targets = semesterOrder.filter(semester => semester !== currentSemester)

  const formatBlockers = (codes: string[]) => codes
    .map(code => resolveCourseDisplayNameByCode(code) ?? code)
    .join(', ')

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        role="dialog"
        aria-label={`Mover ${course.code} a otro semestre`}
        className="m-hoja fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto p-4 pb-[calc(env(safe-area-inset-bottom)+14px)] lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[380px] lg:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="m-agarre lg:hidden" />
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold leading-tight">Mover {course.code}</h3>
            <p className="truncate text-[13px]" style={{ color: 'var(--m-suave)' }}>{course.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="m-barra-icono"
            aria-label="Cerrar"
          >
            ×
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
              ].filter(Boolean).join('. ')
              : null

            return (
              <button
                key={semester}
                type="button"
                disabled={!validation.allowed}
                onClick={() => onConfirmMove(semester)}
                className="m-destino"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-xs" style={{ color: 'var(--m-suave)' }}>
                    {credits} de {total} cr
                  </span>
                </div>
                {reason && (
                  <p className="mt-1 text-[12px]" style={{ color: 'var(--m-aviso)' }}>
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
