'use client'

import { memo, useMemo, type CSSProperties } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Course, CourseStatus } from '@/lib/types'

const STATUS_COLORS: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: { bg: '#D1FAE5', border: '#10B981', text: '#065F46' },
  unlocked: { bg: '#DBEAFE', border: '#3B82F6', text: '#1E40AF' },
  locked: { bg: '#F3F4F6', border: '#9CA3AF', text: '#6B7280' },
  'incomplete-electiva': { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
}

type CourseNodeProps = {
  course: Course
  status: CourseStatus
  specialCount?: 'electiva-prof' | 'cle' | null
  replacedBy?: string
  homologatedBy?: string
  draggable: boolean
  onClick: () => void
}

function CourseNode({ course, status, specialCount, replacedBy, homologatedBy, draggable, onClick }: CourseNodeProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: course.code,
    disabled: !draggable,
  })

  const colors = STATUS_COLORS[status]
  const isLocked = status === 'locked'
  const dragHandleProps = useMemo(() => (draggable ? { ...listeners, ...attributes } : {}), [draggable, listeners, attributes])

  // Debug log
  if (homologatedBy) {
    console.log(`CourseNode ${course.code}: homologatedBy = ${homologatedBy}`)
  }

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: colors.bg,
    border: `2px solid ${colors.border}`,
  }

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, minWidth: '140px', maxWidth: '140px' }}
      className={`flex-shrink-0 relative flex flex-col gap-0.5 rounded-md border border-slate-300 p-2 shadow-sm transition-all ${
        isDragging ? 'z-10 border-dashed opacity-50 shadow-md scale-95' : 'hover:shadow-md'
      } ${isLocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${isOver ? 'ring-1 ring-indigo-400' : ''}`}
      onClick={onClick}
    >
      {course.isOptional && !course.code.startsWith('ELEC') && (
        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white shadow-sm" title="Materia opcional">
          ?
        </span>
      )}

      {specialCount && (
        <span
          className={`absolute -top-1 -left-1 rounded px-1 py-0.5 text-xs font-bold text-white shadow-sm ${
            specialCount === 'cle' ? 'bg-purple-600' : 'bg-green-600'
          }`}
          title={specialCount === 'cle' ? 'Contado como CLE' : 'Contado como Electiva Profesional'}
        >
          {specialCount === 'cle' ? 'C' : 'E'}
        </span>
      )}

      {homologatedBy && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded px-3 py-0.5 text-[10px] font-bold text-white shadow-lg bg-blue-600 z-30 min-w-[80px] text-center whitespace-nowrap" title={`Homologado con ${homologatedBy}`}>
          ← {homologatedBy}
        </span>
      )}

      {replacedBy && (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded px-1 py-0.5 text-xs font-bold text-white shadow-sm bg-orange-600 z-10" title={`Reemplazado por ${replacedBy}`}>
          → {replacedBy}
        </span>
      )}

      <button
        type="button"
        className={`absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 shadow-sm transition-all ${
          draggable ? 'cursor-grab hover:text-gray-800 hover:shadow-md' : 'cursor-not-allowed opacity-20'
        }`}
        onClick={event => event.stopPropagation()}
        {...dragHandleProps}
        disabled={!draggable}
        aria-label="Reordenar"
      >
        <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor">
          <path d="M7 4h6v2H7V4zm0 5h6v2H7V9zm0 5h6v2H7v-2z" />
        </svg>
      </button>

      <div className="flex flex-col gap-0.5 text-xs pr-6" style={{ color: colors.text }}>
        <p className="text-xs font-bold truncate" style={{ color: colors.text }}>
          {course.code}
        </p>
        <p className="text-xs font-medium leading-tight line-clamp-2" style={{ color: colors.text }}>
          {course.name}
        </p>
        <div className="flex items-center justify-between text-xs font-semibold" style={{ color: colors.text }}>
          <span>{specialCount === 'electiva-prof' ? '3' : `${course.credits}`}</span>
        </div>
      </div>
      
      {status === 'completed' && (
        <span className="absolute bottom-1 right-1 text-base font-bold" style={{ color: colors.text }}>✓</span>
      )}
    </div>
  )
}

export default memo(CourseNode)

