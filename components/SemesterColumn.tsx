'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useRejectionShake } from '@/lib/hooks/useRejectionShake'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { semesterCreditWarningText, type SemesterCreditWarning } from '@/lib/curriculumConfig'
import SemesterMenu, { buildSemesterMenuItems } from '@/components/course-map/SemesterMenu'

export type SemesterColumnProps = {
  semester: number
  credits: number
  totalCredits: number
  courseCodes: string[]
  hasCourses: boolean
  children: ReactNode
  onMarkSemesterComplete?: (semester: number) => void
  isComplete?: boolean
  // Cursos bloqueados que impiden marcar el semestre completo (deshabilita el boton).
  completionBlockers?: string[]
  // Presente si el semestre pasa el tope normal de creditos (solo valido extracreditado).
  creditWarning?: SemesterCreditWarning
  // Mientras se arrastra una materia que aqui no cabe: creditos con los que quedaria y maximo.
  dragOverflow?: { total: number; max: number }
  // Id del ultimo rechazo por maximo de creditos que incluye este semestre (sacude al cambiar).
  rejectionKey?: number
  width?: number
  isCustom?: boolean
  onRemoveSemester?: (semester: number) => void
  theme?: 'light' | 'dark'
  isIntersemestral?: boolean
  onToggleIntersemestral?: (semester: number) => void
  label?: string
  onMoveLeft?: (semester: number) => void
  onMoveRight?: (semester: number) => void
}

export function semesterCompleteTitle(isComplete: boolean | undefined, completionBlockers: string[]): string {
  if (isComplete) return 'Desmarcar semestre completo'
  if (completionBlockers.length > 0) {
    return `No puedes marcar el semestre: faltan prerrequisitos de ${completionBlockers.join(', ')}`
  }
  return 'Marcar semestre completo'
}

export default function SemesterColumn({
  semester,
  credits,
  totalCredits,
  courseCodes,
  hasCourses,
  children,
  onMarkSemesterComplete,
  isComplete,
  completionBlockers = [],
  creditWarning,
  dragOverflow,
  rejectionKey,
  width,
  isCustom,
  onRemoveSemester,
  theme,
  isIntersemestral,
  onToggleIntersemestral,
  label,
  onMoveLeft,
  onMoveRight,
}: Readonly<SemesterColumnProps>) {
  const containerId = `semester-${semester}`
  const { setNodeRef, isOver } = useDroppable({ id: containerId })
  const shakeControls = useRejectionShake(rejectionKey)
  const isRejected = Boolean(rejectionKey)
  const blockedDrop = Boolean(dragOverflow && isOver)
  const isDark = theme === 'dark'
  const displayLabel = label ?? (isIntersemestral ? 'Intersemestral' : `Semestre ${semester}`)
  const progress = totalCredits > 0 ? Math.min(100, Math.round((credits / totalCredits) * 100)) : 0
  const menuItems = buildSemesterMenuItems({
    semester,
    isCustom,
    isIntersemestral,
    onToggleIntersemestral,
    onMoveLeft,
    onMoveRight,
    onRemoveSemester,
  })

  return (
    <motion.div
      animate={shakeControls}
      data-full-for-drag={dragOverflow ? 'true' : undefined}
      className={`semester-card relative flex min-w-0 flex-col gap-1 rounded-lg border shadow-sm transition-shadow ${
        isRejected || dragOverflow
          ? 'border-rose-400 ring-2 ring-rose-400/70'
          : (isDark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-white/70')
      }`}
      style={width ? { width: '100%', maxWidth: width, margin: '0 auto' } : undefined}
    >
      <div
        className={`rounded-t-lg border-b border-t-[3px] px-2 pb-1.5 pt-1 ${
          isIntersemestral ? 'border-t-emerald-500' : 'border-t-indigo-500'
        } ${
          isDark
            ? `border-b-slate-700 ${isIntersemestral ? 'bg-emerald-950/40' : 'bg-indigo-950/40'}`
            : `border-b-slate-200 ${isIntersemestral ? 'bg-emerald-50' : 'bg-indigo-50/80'}`
        }`}
      >
        <div className="flex items-center gap-1">
          <span
            className={`min-w-0 flex-1 truncate text-[13px] font-bold leading-tight ${
              isIntersemestral ? (isDark ? 'text-emerald-200' : 'text-emerald-800') : (isDark ? 'text-indigo-200' : 'text-indigo-800')
            }`}
          >
            {displayLabel}
          </span>

          {onMarkSemesterComplete && (
            <button
              onClick={() => onMarkSemesterComplete(semester)}
              data-tour="tour-semester-complete"
              disabled={!isComplete && completionBlockers.length > 0}
              aria-label="Marcar semestre completo"
              className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded border-2 transition-all ${
                isComplete
                  ? 'border-green-500 bg-green-500 hover:bg-green-600'
                  : completionBlockers.length > 0
                    ? `cursor-not-allowed opacity-40 ${isDark ? 'border-slate-500' : 'border-slate-300'}`
                    : (isDark ? 'border-slate-400 hover:border-slate-200' : 'border-slate-400 hover:border-slate-600')
              }`}
              title={semesterCompleteTitle(isComplete, completionBlockers)}
            >
              {isComplete ? (
                <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : null}
            </button>
          )}

          <SemesterMenu items={menuItems} semesterLabel={displayLabel} theme={isDark ? 'dark' : 'light'} />
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          <div className={`h-1 min-w-0 flex-1 overflow-hidden rounded-full ${isDark ? 'bg-slate-700/70' : 'bg-slate-200'}`} aria-hidden="true">
            <div className="h-1 rounded-full bg-green-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <span
            className={`flex-shrink-0 text-[11px] font-semibold tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
            title={`${credits} de ${totalCredits} créditos aprobados en este semestre`}
          >
            {credits}/{totalCredits} cr
          </span>
        </div>
      </div>

      <div
        ref={setNodeRef}
        className={`semester-drop flex flex-col gap-1.5 px-1.5 pb-1.5 pt-1.5 transition-all duration-200 min-h-[72px] ${
          blockedDrop
            ? (theme === 'dark' ? 'bg-rose-950/40 ring-2 ring-rose-500 ring-inset' : 'bg-rose-50 ring-2 ring-rose-500 ring-inset')
            : isOver
            ? (isIntersemestral
                ? 'bg-gradient-to-r from-emerald-100 to-teal-100 ring-2 ring-emerald-500 ring-inset shadow-inner'
                : 'bg-gradient-to-r from-indigo-100 to-blue-100 ring-2 ring-indigo-500 ring-inset shadow-inner')
            : (isIntersemestral
                ? (theme === 'dark' ? 'bg-emerald-900/10' : 'bg-emerald-50/40')
                : 'bg-transparent')
        }`}
      >
        {dragOverflow && (
          <p
            data-testid="semester-full-badge"
            className={`mx-1.5 flex items-start gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-bold leading-snug text-white ${blockedDrop ? 'bg-rose-600' : 'bg-rose-500/90'}`}
          >
            <span aria-hidden="true">⛔</span>
            <span>
              {blockedDrop ? 'No cabe aquí: ' : 'Lleno: '}quedaría con {dragOverflow.total} de {dragOverflow.max} créditos máximos.
            </span>
          </p>
        )}

        {creditWarning && (
        <p
          role="status"
          className={`mx-1.5 flex items-start gap-1.5 rounded-md border px-2 py-1.5 text-[11px] font-semibold leading-snug ${
            theme === 'dark' ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <span aria-hidden="true">⚠</span>
          <span>{semesterCreditWarningText(creditWarning)}</span>
        </p>
      )}

      <SortableContext id={containerId} items={courseCodes} strategy={verticalListSortingStrategy}>
          {hasCourses ? (
            children
          ) : (
            <div className={`rounded-md border-2 border-dashed py-3 px-4 text-center flex flex-col items-center justify-center gap-0.5 w-full min-h-[56px] transition-all ${
              isOver
                ? (isIntersemestral ? 'border-emerald-400 bg-emerald-50 scale-105' : 'border-indigo-400 bg-indigo-50 scale-105')
                : 'border-slate-300 bg-slate-50'
            }`}>
              <span className={`text-xs font-semibold ${isOver ? (isIntersemestral ? 'text-emerald-600' : 'text-indigo-600') : 'text-slate-500'}`}>
                {isOver ? '↓ Soltar aquí' : '+'}
              </span>
            </div>
          )}
        </SortableContext>
      </div>
    </motion.div>
  )
}
