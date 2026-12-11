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
  // Los semestres normales se ven como un numero grande; los demas, con su nombre.
  const shortLabel = isIntersemestral ? null : (displayLabel.match(/^Semestre (\d+)$/)?.[1] ?? null)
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
      className={`semester-card m-sem relative flex min-w-0 flex-col ${isIntersemestral ? 'inter' : ''} ${
        isRejected || dragOverflow ? 'rechazo ring-2 ring-rose-400' : ''
      }`}
      style={width ? { width: '100%', maxWidth: width, margin: '0 auto' } : undefined}
    >
      <div className="m-sem-cab">
        {shortLabel ? (
          <b className="m-sem-num" aria-hidden="true">{shortLabel}</b>
        ) : (
          <b className="m-sem-nombre">{displayLabel}</b>
        )}
        {shortLabel && <span className="sr-only">{displayLabel}</span>}
        <span
          className={`m-sem-cr ${creditWarning ? 'pasa' : ''}`}
          title={`${credits} de ${totalCredits} créditos aprobados en este semestre`}
        >
          {credits} de {totalCredits} cr
        </span>
        <span className="m-sem-acciones">
          {onMarkSemesterComplete && (
            <button
              onClick={() => onMarkSemesterComplete(semester)}
              data-tour="tour-semester-complete"
              disabled={!isComplete && completionBlockers.length > 0}
              aria-label="Marcar semestre completo"
              aria-pressed={Boolean(isComplete)}
              className={`m-sem-check ${isComplete ? 'si' : ''}`}
              title={semesterCompleteTitle(isComplete, completionBlockers)}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </button>
          )}
          <SemesterMenu items={menuItems} semesterLabel={displayLabel} theme={isDark ? 'dark' : 'light'} />
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={`semester-drop m-sem-zona ${blockedDrop ? 'bloqueada' : isOver ? 'destino' : ''}`}
      >
        {dragOverflow && (
          <p data-testid="semester-full-badge" className={`m-sem-aviso ${blockedDrop ? 'fuerte' : ''}`}>
            {blockedDrop ? 'No cabe aquí: ' : 'Lleno: '}quedaría con {dragOverflow.total} de {dragOverflow.max} créditos máximos.
          </p>
        )}

        {creditWarning && (
          <p role="status" className="m-sem-nota">{semesterCreditWarningText(creditWarning)}</p>
        )}

        <SortableContext id={containerId} items={courseCodes} strategy={verticalListSortingStrategy}>
          {hasCourses ? (
            children
          ) : (
            <div className={`m-sem-vacio ${isOver ? 'destino' : ''}`}>
              {isOver ? 'Suéltala aquí' : 'Arrastra materias aquí'}
            </div>
          )}
        </SortableContext>
      </div>
    </motion.div>
  )
}
