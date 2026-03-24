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
  isOverlay?: boolean
  isSelected?: boolean
  detailVisible?: boolean
  dependencyKind?: 'prereq' | 'coreq' | null
  dependencyAccent?: string
  onClick: () => void
  onDetailClick?: () => void
}

function CourseNode({ course, status, specialCount, replacedBy, homologatedBy, curriculumConfig, draggable, isOverlay = false, isSelected = false, detailVisible = false, dependencyKind = null, dependencyAccent, onClick, onDetailClick }: Readonly<CourseNodeProps>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: course.code,
    disabled: !draggable,
  })

  const colors = STATUS_COLORS[status]
  const dragHandleProps = useMemo(() => (draggable ? { ...listeners, ...attributes } : {}), [draggable, listeners, attributes])
  
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: colors.bg,
    border: `2px solid ${colors.border}`,
    ...(dependencyAccent
      ? {
          borderLeftColor: dependencyAccent,
          borderLeftWidth: '4px',
        }
      : {}),
  }

  const handleClick = (e: React.MouseEvent) => {
    // Solo abrir modal si no está dragging
    if (!isDragging) {
      onClick()
    }
  }

  const handleDetailClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!isDragging && onDetailClick) {
      onDetailClick()
    }
  }

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={style}
      className={`course-node relative flex h-[88px] ${isOverlay ? 'w-[138px] sm:w-[156px]' : 'w-full'} flex-shrink-0 flex-col gap-1 overflow-hidden rounded-md border border-slate-300 p-1.5 shadow-sm transition-all sm:h-[94px] sm:p-1.5 ${
        isDragging ? 'z-10 border-dashed opacity-50 shadow-md scale-95' : 'hover:shadow-md'
      } ${status === 'locked' ? 'opacity-45' : ''} ${isOver ? 'ring-1 ring-indigo-400' : ''} ${isSelected ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-transparent' : ''} cursor-pointer`}
      onClick={handleClick}
      data-dnd-draggable={draggable ? 'true' : 'false'}
      title={detailVisible ? 'Ocultar detalle de materia' : 'Ver detalle de materia'}
    >
      {dependencyKind && dependencyAccent && (
        <span
          className="absolute bottom-1 left-1 rounded px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white"
          style={{ backgroundColor: dependencyAccent }}
          title={dependencyKind === 'prereq' ? 'Es prerrequisito de la materia seleccionada' : 'Es corequisito de la materia seleccionada'}
        >
          {dependencyKind === 'prereq' ? 'Pre' : 'Co'}
        </span>
      )}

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

      <div
        className={`drag-handle absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 shadow-sm transition-all sm:h-4 sm:w-4 ${
          draggable ? 'cursor-grab hover:text-gray-800 hover:shadow-md' : 'cursor-not-allowed opacity-20'
        }`}
        onClick={event => event.stopPropagation()}
        {...dragHandleProps}
        aria-hidden="true"
      >
        <svg viewBox="0 0 20 20" className="h-[10px] w-[10px]" fill="currentColor">
          <path d="M7 4h6v2H7V4zm0 5h6v2H7V9zm0 5h6v2H7v-2z" />
        </svg>
      </div>

      <div className="flex h-full flex-col gap-0.5 text-[10px] leading-[1.1] sm:text-[10.5px]" style={{ color: colors.text }}>
        <p className="text-[10px] font-bold leading-tight sm:text-[10.5px] truncate" style={{ color: colors.text }}>
          {course.code}
        </p>
        <p className="line-clamp-2 text-[10px] font-medium leading-tight sm:text-[10.5px]" style={{ color: colors.text }}>
          {course.name}
        </p>
        <div className="mt-auto flex items-center justify-between text-[10px] font-semibold sm:text-[10.5px]" style={{ color: colors.text }}>
          <span>{specialCount === 'electiva-prof' ? '3' : `${course.credits}`}</span>
          {status === 'completed' && (
            <span className="text-sm font-bold" style={{ color: colors.text }}>✓</span>
          )}
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleDetailClick}
            className="rounded-md border px-1.5 py-0.5 text-[8.5px] font-semibold leading-tight shadow-sm"
            style={{
              borderColor: detailVisible ? 'rgba(14, 165, 233, 0.95)' : 'rgba(148, 163, 184, 0.9)',
              background: detailVisible ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.95) 0%, rgba(2, 132, 199, 0.95) 100%)' : 'rgba(226, 232, 240, 0.92)',
              color: detailVisible ? 'rgb(248, 250, 252)' : 'rgb(15, 23, 42)',
            }}
            title={detailVisible ? 'Ocultar detalle de materia' : 'Ver detalle de materia'}
          >
            {detailVisible ? 'Ocultar' : 'Detalle'}
          </button>
        </div>
      </div>
    </button>
  )
}

export default memo(CourseNode)

