'use client'

import { memo, useMemo, type CSSProperties } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Course, CourseStatus, CurriculumConfig } from '@/lib/types'
import { isElectiveLikeCourse } from '@/lib/services/optionalCoursesService'

const STATUS_COLORS: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: {
    bg: 'var(--status-completed-bg)',
    border: 'var(--status-completed-border)',
    text: 'var(--status-completed-text)',
  },
  unlocked: {
    bg: 'var(--status-unlocked-bg)',
    border: 'var(--status-unlocked-border)',
    text: 'var(--status-unlocked-text)',
  },
  locked: {
    bg: 'var(--status-locked-bg)',
    border: 'var(--status-locked-border)',
    text: 'var(--status-locked-text)',
  },
  'incomplete-electiva': {
    bg: 'var(--status-electiva-bg)',
    border: 'var(--status-electiva-border)',
    text: 'var(--status-electiva-text)',
  },
}

type CourseNodeProps = {
  course: Course
  status: CourseStatus
  specialCount?: 'electiva-prof' | 'cle' | null
  replacedBy?: string
  homologatedBy?: string
  curriculumConfig?: CurriculumConfig
  draggable: boolean
  onClick: () => void
}

function CourseNode({ course, status, specialCount, replacedBy, homologatedBy, curriculumConfig, draggable, onClick }: CourseNodeProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: course.code,
    disabled: !draggable,
  })

  const colors = STATUS_COLORS[status]
  const isLocked = status === 'locked'
  const dragHandleProps = useMemo(() => (draggable ? { ...listeners, ...attributes } : {}), [draggable, listeners, attributes])
  
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: colors.bg,
    border: `2px solid ${colors.border}`,
  }

  const handleClick = (e: React.MouseEvent) => {
    // Solo abrir modal si no está dragging
    if (!isDragging) {
      onClick()
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex min-w-[112px] max-w-[112px] flex-shrink-0 flex-col gap-[2px] rounded-md border border-slate-300 p-1.5 shadow-sm transition-all sm:min-w-[132px] sm:max-w-[132px] sm:p-[6px] ${
        isDragging ? 'z-10 border-dashed opacity-50 shadow-md scale-95' : 'hover:shadow-md'
      } ${isLocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${isOver ? 'ring-1 ring-indigo-400' : ''}`}
      onClick={handleClick}
      data-dnd-draggable={draggable ? 'true' : 'false'}
    >
      {course.isOptional && !isElectiveLikeCourse(course, curriculumConfig) && (
        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white shadow-sm" title="Materia opcional">
          ?
        </span>
      )}

      {specialCount && (
        <span
          className={`absolute -top-1 -left-1 rounded px-1 py-0.5 text-[10px] font-bold text-white shadow-sm ${
            specialCount === 'cle' ? 'bg-purple-600' : 'bg-green-600'
          }`}
          title={specialCount === 'cle' ? 'Contado como CLE' : 'Contado como Electiva Profesional'}
        >
          {specialCount === 'cle' ? 'CLE' : 'ELEC'}
        </span>
      )}

      {homologatedBy && (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded px-1 py-0.5 text-xs font-bold text-white shadow-sm bg-blue-600 z-30 min-w-[90px]" title={`Homologado con ${homologatedBy}`}>
          → {homologatedBy} (3/{`${course.credits}`} créditos)
        </span>
      )}

      {replacedBy && (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded px-1 py-0.5 text-xs font-bold text-white shadow-sm bg-orange-600 z-30 min-w-[90px]" title={`Reemplazado por ${replacedBy}`}>
          → {replacedBy}    (3/{`${course.credits}`} créditos)
        </span>
      )}

      <button
        type="button"
        className={`drag-handle absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 shadow-sm transition-all sm:h-4 sm:w-4 ${
          draggable ? 'cursor-grab hover:text-gray-800 hover:shadow-md' : 'cursor-not-allowed opacity-20'
        }`}
        onClick={event => event.stopPropagation()}
        {...dragHandleProps}
        disabled={!draggable}
        aria-label="Reordenar"
      >
        <svg viewBox="0 0 20 20" className="h-[10px] w-[10px]" fill="currentColor">
          <path d="M7 4h6v2H7V4zm0 5h6v2H7V9zm0 5h6v2H7v-2z" />
        </svg>
      </button>

      <div className="flex flex-col gap-[2px] text-[10px] leading-[1.1] sm:text-[10.5px]" style={{ color: colors.text }}>
        <p className="text-[10px] font-bold sm:text-[10.5px] sm:truncate" style={{ color: colors.text }}>
          {course.code}
        </p>
        <p className="line-clamp-2 text-[10px] font-medium leading-tight sm:text-[10.5px]" style={{ color: colors.text }}>
          {course.name}
        </p>
        <div className="flex items-center justify-between text-[10px] font-semibold sm:text-[10.5px]" style={{ color: colors.text }}>
          <span>{specialCount === 'electiva-prof' ? '3' : `${course.credits}`}</span>
          {status === 'completed' && (
            <span className="text-sm font-bold" style={{ color: colors.text }}>✓</span>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(CourseNode)

