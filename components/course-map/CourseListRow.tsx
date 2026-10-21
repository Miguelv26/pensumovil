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
      className={`relative flex w-full items-center gap-2 rounded-xl border py-2 pl-3 pr-2 text-left transition-all ${course.transitionStatus === 'not-needed' ? 'opacity-55' : ''} ${
        detailVisible ? 'ring-2 ring-sky-400' : ''
      } ${isDimmed ? 'opacity-45' : ''} ${isDark ? 'border-slate-800' : 'border-slate-200'}`}
      style={{ background: colors.bg }}
    >
      {leftAccent && (
        <span
          className="absolute inset-y-1 left-0 w-1 rounded-l-xl"
          style={{ backgroundColor: leftAccent }}
          aria-hidden="true"
        />
      )}

      <span
        className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold"
        style={{ background: colors.border, color: '#fff' }}
        aria-hidden="true"
      >
        {STATUS_ICONS[status]}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[10px] font-semibold uppercase tracking-wide" style={{ color: colors.text, opacity: 0.75 }}>
            {course.code}
          </span>
          {specialCount && (
            <span className={`rounded px-1 py-0.5 text-[9px] font-bold text-white ${specialCount === 'cle' ? 'bg-purple-600' : 'bg-green-600'}`}>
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
        <p className="line-clamp-2 text-sm font-bold leading-tight" style={{ color: colors.text }}>
          {course.name}
        </p>
        {badgeText && (
          <p className="truncate text-[10px]" style={{ color: colors.text, opacity: 0.75 }}>
            → {badgeText}
          </p>
        )}
      </div>

      <div className="flex flex-shrink-0 flex-col items-end gap-1">
        <div className="text-right">
          <p className="text-sm font-bold leading-none" style={{ color: colors.text }}>
            {course.transitionStatus === 'not-needed' ? '—' : `${creditLabel} cr`}
          </p>
          {transitionBadgeLabel(course) && (
            <p
              className={`mb-0.5 inline-block rounded px-1 text-[9px] font-bold uppercase ${course.transitionStatus === 'not-needed' ? 'bg-slate-500/20' : 'bg-indigo-500 text-white'}`}
              title={course.transitionNote}
            >
              {transitionBadgeLabel(course)}
            </p>
          )}
          <p className="text-[9px] font-semibold uppercase tracking-wide leading-tight" style={{ color: colors.text, opacity: 0.75 }}>
            {STATUS_LABELS[status]}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDetailClick}
          data-tour="tour-course-detail"
          className={`min-h-[30px] rounded-md border px-2 py-1 text-[10px] font-semibold shadow-sm ${
            detailVisible
              ? 'border-sky-400 bg-sky-500 text-white'
              : (isDark ? 'border-slate-600 bg-slate-800 text-slate-200' : 'border-slate-300 bg-white text-slate-700')
          }`}
        >
          {detailVisible ? 'Ocultar' : 'Detalle'}
        </button>
      </div>
    </div>
  )
}

export default memo(CourseListRow)
