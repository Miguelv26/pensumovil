'use client'

import { memo } from 'react'
import { Handle, Position, NodeProps, Node } from '@xyflow/react'
import { CourseNodeData, CourseStatus } from '@/lib/types'

const STATUS_COLORS: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: { bg: '#D1FAE5', border: '#10B981', text: '#065F46' },
  unlocked: { bg: '#DBEAFE', border: '#3B82F6', text: '#1E40AF' },
  locked: { bg: '#F3F4F6', border: '#9CA3AF', text: '#6B7280' },
  'incomplete-electiva': { bg: '#FEF3C7', border: '#FBBF24', text: '#92400E' }, // Yellow for incomplete electiva
}

export default memo(function CourseNode({ data, selected }: NodeProps<Node<CourseNodeData>>) {
  if (!data) return null
const { course, status, specialCount, replacedBy, homologatedBy } = data
  const colors = STATUS_COLORS[status]
  const isLocked = status === 'locked'
  const isOptional =
    course.isOptional && (course.optionalGroup === 'additional-courses' || course.optionalGroup === 'web-empresarial')

  return (
    <div
      className="relative transition-all duration-200 hover:scale-105"
      style={{
        background: colors.bg,
        border: `3px solid ${selected ? '#F59E0B' : colors.border}`,
        borderRadius: '16px',
        padding: '20px',
        width: '260px',
        height: '200px',
        opacity: isLocked ? 0.5 : 1,
        cursor: isLocked ? 'not-allowed' : 'pointer',
        boxShadow: selected 
          ? '0 12px 24px rgba(0, 0, 0, 0.2)' 
          : isLocked 
            ? '0 2px 4px rgba(0, 0, 0, 0.1)' 
            : '0 6px 12px rgba(0, 0, 0, 0.15)',
        transition: 'all 0.2s ease',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {isOptional && (
        <div
          className="absolute -top-2 -right-2 bg-amber-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-md"
          title="Materia opcional - Elige una del grupo"
        >
          ?
        </div>
      )}
      {specialCount && (
        <div
          className={`absolute -top-2 -left-2 text-white text-xs font-bold rounded px-2 py-1 shadow-md ${
            specialCount === 'cle' ? 'bg-purple-600' : 'bg-green-600'
          }`}
          title={specialCount === 'cle' ? 'Contado como CLE' : 'Contado como Electiva Profesional'}
        >
          {specialCount === 'cle' ? 'CLE' : 'ELEC'}
        </div>
      )}
      {replacedBy && (
        <div
          className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-orange-600 text-white text-xs font-bold rounded px-2 py-1 shadow-md whitespace-nowrap"
          title={`Reemplazado por ${replacedBy}`}
        >
          → {replacedBy}
        </div>
      )}
      {homologatedBy && (
        <div
          className="absolute top-1/2 -right-2 transform -translate-y-1/2 bg-blue-600 text-white text-xs font-bold rounded px-2 py-1 shadow-md whitespace-nowrap"
          title={`Homologado con ${homologatedBy}`}
        >
          🔄 {homologatedBy}
        </div>
      )}
      <div className="text-center h-full flex flex-col justify-between">
        <div>
          <div
            style={{
              fontWeight: 'bold',
              fontSize: '16px',
              marginBottom: '6px',
              color: colors.text,
              letterSpacing: '0.5px',
            }}
          >
            {course.code}
          </div>
          {course.prereq && course.prereq.length > 0 && (
            <div
              style={{
                fontSize: '11px',
                color: '#d97706',
                marginBottom: '8px',
                fontWeight: '700',
                backgroundColor: 'rgba(217, 119, 6, 0.1)',
                padding: '4px 6px',
                borderRadius: '4px',
                border: `1px solid ${colors.border}`,
              }}
            >
              {course.prereq.join(', ')}
            </div>
          )}
          <div
            style={{
              fontSize: '13px',
              lineHeight: '1.5',
              color: colors.text,
              fontWeight: '500',
            }}
          >
            {course.name}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div
            style={{
              fontSize: '11px',
              color: colors.text,
              opacity: 0.8,
              fontWeight: '600',
            }}
          >
            {specialCount === 'electiva-prof' ? '3/4 créditos' : `${course.credits} créditos`}
          </div>
          {status === 'completed' && (
            <div
              style={{
                fontSize: '24px',
                color: colors.border,
                lineHeight: '1',
              }}
            >
              ✓
            </div>
          )}
          {status === 'unlocked' && !isLocked && (
            <div
              style={{
                fontSize: '18px',
                color: colors.border,
                opacity: 0.6,
              }}
            >
              →
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

