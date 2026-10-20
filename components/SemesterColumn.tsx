'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useRejectionShake } from '@/lib/hooks/useRejectionShake'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { semesterCreditWarningText, type SemesterCreditWarning } from '@/lib/curriculumConfig'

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

  return (
    <motion.div
      animate={shakeControls}
      data-full-for-drag={dragOverflow ? 'true' : undefined}
      className={`semester-card relative flex min-w-0 flex-col gap-1 rounded-lg border shadow-sm transition-shadow ${
        isRejected || dragOverflow ? 'border-rose-400 ring-2 ring-rose-400/70' : 'border-slate-300'
      }`}
      style={width ? { width: '100%', maxWidth: width, margin: '0 auto' } : undefined}
    >
      <div className={`flex flex-wrap items-center justify-between gap-1 border-b border-slate-300 px-2 py-1.5 sm:gap-1 sm:px-3 rounded-t-lg ${
        isIntersemestral ? 'bg-gradient-to-r from-emerald-600 to-teal-600' : 'bg-gradient-to-r from-indigo-600 to-blue-600'
      }`}>
        {onToggleIntersemestral ? (
          <button
            onClick={() => onToggleIntersemestral(semester)}
            className={`text-xs font-bold rounded focus:outline-none focus:ring-2 focus:ring-offset-1 underline decoration-dotted underline-offset-2 transition-colors ${
              theme === 'dark'
                ? 'text-white/90 hover:text-white focus:ring-sky-400 focus:ring-offset-slate-900'
                : 'text-white hover:text-white focus:ring-sky-300 focus:ring-offset-white'
            }`}
            title={isIntersemestral ? 'Quitar intersemestral' : 'Marcar como intersemestral'}
          >
            {label ?? (isIntersemestral ? 'Intersemestral' : `Semestre ${semester}`)}
          </button>
        ) : (
          <span className="text-xs font-bold text-white">{label ?? (isIntersemestral ? 'Intersemestral' : `Semestre ${semester}`)}</span>
        )}

        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1">
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded text-xs ${
            isIntersemestral ? 'text-emerald-100 bg-emerald-700/40' : 'text-indigo-100 bg-indigo-700/40'
          } whitespace-nowrap`}>
            {credits}/{totalCredits} créditos
          </span>

          {isCustom && onMoveLeft && onMoveRight && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onMoveLeft(semester)}
                className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-indigo-200 border border-indigo-600/60 hover:bg-slate-700 focus:ring-indigo-600/60'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 focus:ring-indigo-300 focus:ring-offset-white'
                }`}
                title="Mover semestre a la izquierda"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                onClick={() => onMoveRight(semester)}
                className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-indigo-200 border border-indigo-600/60 hover:bg-slate-700 focus:ring-indigo-600/60'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 focus:ring-indigo-300 focus:ring-offset-white'
                }`}
                title="Mover semestre a la derecha"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          )}

          {onMarkSemesterComplete && (
            <button
              onClick={() => onMarkSemesterComplete(semester)}
              data-tour="tour-semester-complete"
              disabled={!isComplete && completionBlockers.length > 0}
              aria-label="Marcar semestre completo"
              className={`flex items-center justify-center w-5 h-5 border-2 rounded transition-all ${
                isComplete
                  ? 'bg-green-400 border-green-500 hover:bg-green-500'
                  : completionBlockers.length > 0
                    ? 'border-slate-300/50 cursor-not-allowed opacity-50'
                    : 'border-slate-300 hover:border-slate-400'
              }`}
              title={semesterCompleteTitle(isComplete, completionBlockers)}
            >
              {isComplete ? (
                <svg className="h-3.5 w-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : null}
            </button>
          )}

          {onRemoveSemester && isCustom && (
            <button
              onClick={() => onRemoveSemester(semester)}
              aria-label="Eliminar semestre"
              className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                theme === 'dark'
                  ? 'bg-red-900/30 text-red-200 border border-red-500/60 hover:bg-red-800/50 hover:text-red-100 focus:ring-red-500/60 focus:ring-offset-0'
                  : 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-300 focus:ring-offset-white'
              }`}
              title="Eliminar este semestre"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M9 6v12M15 6v12M4 6l1 14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2l1-14" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div
        ref={setNodeRef}
        className={`semester-drop flex flex-col gap-1 px-2 pb-2 pt-1 transition-all duration-200 min-h-[90px] ${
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
            <div className={`rounded-md border-2 border-dashed py-3 px-4 text-center flex flex-col items-center justify-center gap-0.5 w-full min-h-[80px] transition-all ${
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
