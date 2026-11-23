'use client'

import { memo } from 'react'
import type { Course, CourseStatus } from '@/lib/types'
import { CourseEditMarkBadge, useCourseEditMark } from '@/lib/curriculumEditsContext'
import { transitionBadgeLabel } from '@/lib/generalEducationTransition'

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

const STATUS_LABELS: Record<CourseStatus, string> = {
  completed: 'Aprobada',
  unlocked: 'Disponible',
  locked: 'Bloqueada',
  'incomplete-electiva': 'Pendiente',
}

const STATUS_ICONS: Record<CourseStatus, string> = {
  completed: '✓',
  unlocked: '○',
  locked: '🔒',
  'incomplete-electiva': '!',
}

export type CourseListRowProps = {
  course: Course
  status: CourseStatus
  specialCount?: 'electiva-prof' | 'cle' | null
  creditDisplay?: string
  replacedBy?: string
  homologatedBy?: string
  scienceHomologatedBy?: string
  isSelected?: boolean
  detailVisible?: boolean
  dependencyKind?: 'prereq' | 'dependent' | 'coreq' | null
  dependencyAccent?: string
  areaAccent?: string
  isDimmed?: boolean
  theme?: 'light' | 'dark'
  onClick: () => void
  onDetailClick: () => void
}

function CourseListRow({
  course,
  status,
  specialCount,
  creditDisplay,
  replacedBy,
  homologatedBy,
  scienceHomologatedBy,
  detailVisible = false,
  dependencyKind = null,
  dependencyAccent,
  areaAccent,
  isDimmed = false,
  theme = 'light',
  onClick,
  onDetailClick,
}: Readonly<CourseListRowProps>) {
  const isDark = theme === 'dark'
  const editMark = useCourseEditMark(course.code)
  const colors = STATUS_COLORS[status]
  const badgeText = homologatedBy ?? scienceHomologatedBy ?? replacedBy
  const creditLabel = specialCount === 'electiva-prof' ? '2' : (creditDisplay ?? `${course.credits}`)

  const leftAccent = dependencyKind === 'prereq'
    ? 'var(--path-ring)'
    : dependencyKind === 'dependent'
      ? 'var(--path-ring-dependent)'
      : dependencyKind === 'coreq'
        ? dependencyAccent
        : areaAccent

  const handleDetailClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDetailClick()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      data-course-code={course.code}
      role="button"
      tabIndex={0}
      title="Toca para marcar/desmarcar como completada"
      className={`relative flex w-full items-center gap-2.5 rounded-lg border py-1.5 pl-2.5 pr-1 text-left transition-all ${course.transitionStatus === 'not-needed' ? 'opacity-55' : ''} ${
        detailVisible ? 'ring-2 ring-sky-400' : ''
      } ${isDimmed ? 'opacity-45' : ''} ${isDark ? 'border-slate-800' : 'border-slate-200'}`}
      style={{ background: colors.bg }}
    >
      {leftAccent && (
        <span
          className="absolute inset-y-1 left-0 w-1 rounded-l-lg"
          style={{ backgroundColor: leftAccent }}
          aria-hidden="true"
        />
      )}

      <span
        className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
        style={{ background: colors.border, color: '#fff' }}
        aria-hidden="true"
      >
        {STATUS_ICONS[status]}
      </span>
      <span className="sr-only">{STATUS_LABELS[status]}:</span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[11px] font-semibold tracking-wide" style={{ color: colors.text, opacity: 0.8 }}>
            {course.code}
          </span>
          {specialCount && (
            <span className={`rounded px-1 text-[9px] font-bold leading-[14px] text-white ${specialCount === 'cle' ? 'bg-purple-600' : 'bg-green-600'}`}>
              {specialCount === 'cle' ? 'CLE' : 'ELEC'}
            </span>
          )}
          <CourseEditMarkBadge mark={editMark} />
          {course.isOptional && (
            <span className="rounded-full bg-blue-500 px-1.5 text-[9px] font-bold text-white" title="Materia opcional">
              ?
            </span>
          )}
        </div>
        <p className="line-clamp-2 text-[13px] font-bold leading-tight" style={{ color: colors.text }}>
          {course.name}
        </p>
        {(badgeText || transitionBadgeLabel(course)) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            {transitionBadgeLabel(course) && (
              <span
                className={`rounded px-1 text-[9px] font-bold uppercase leading-[14px] ${course.transitionStatus === 'not-needed' ? 'bg-slate-500/20' : 'bg-indigo-500 text-white'}`}
                style={course.transitionStatus === 'not-needed' ? { color: colors.text } : undefined}
                title={course.transitionNote}
              >
                {transitionBadgeLabel(course)}
              </span>
            )}
            {badgeText && (
              <span className="truncate text-[10px]" style={{ color: colors.text, opacity: 0.8 }}>
                → {badgeText}
              </span>
            )}
          </div>
        )}
      </div>

      <span className="flex-shrink-0 text-[13px] font-bold tabular-nums" style={{ color: colors.text }}>
        {course.transitionStatus === 'not-needed' ? '—' : `${creditLabel} cr`}
      </span>

      {/* Area tactil de 32 px con un circulo visible mas pequeño. */}
      <button
        type="button"
        onClick={handleDetailClick}
        data-tour="tour-course-detail"
        aria-label={detailVisible ? 'Ocultar detalle de materia' : 'Detalle de materia'}
        aria-pressed={detailVisible}
        title={detailVisible ? 'Ocultar detalle de materia' : 'Ver detalle de materia'}
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border ${
            detailVisible
              ? 'border-sky-400 bg-sky-500 text-white'
              : (isDark ? 'border-slate-600 bg-slate-800 text-slate-200' : 'border-slate-300 bg-white text-slate-700')
          }`}
          aria-hidden="true"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16v-4M12 8h.01" />
          </svg>
        </span>
      </button>
    </div>
  )
}

export default memo(CourseListRow)
