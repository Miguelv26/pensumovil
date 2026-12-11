'use client'

import { memo, type CSSProperties } from 'react'
import type { Course, CourseStatus } from '@/lib/types'
import { CourseEditMarkBadge, useCourseEditMark } from '@/lib/curriculumEditsContext'
import { transitionBadgeLabel } from '@/lib/generalEducationTransition'
import { bandTextColor } from '@/lib/catalogDisplay'

const STATUS_LABELS: Record<CourseStatus, string> = {
  completed: 'Ya la viste',
  unlocked: 'La puedes ver',
  locked: 'Te falta un prerrequisito',
  'incomplete-electiva': 'Falta escoger la materia',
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
  alternativeTakenBy?: string
  onClick: () => void
  onDetailClick: () => void
}

/**
 * Materia en la lista del celular: la misma tarjeta con cinta del mapa, a lo ancho. Tocarla abre
 * su detalle (desde ahi se mueve de semestre: en el celular no se arrastra, para no moverla sin
 * querer al hacer scroll). Tocar la cinta la marca o desmarca.
 */
function CourseListRow({
  course,
  status,
  specialCount,
  creditDisplay,
  replacedBy,
  homologatedBy,
  scienceHomologatedBy,
  detailVisible = false,
  areaAccent,
  isDimmed = false,
  alternativeTakenBy,
  onClick,
  onDetailClick,
}: Readonly<CourseListRowProps>) {
  const editMark = useCourseEditMark(course.code)
  const completed = status === 'completed'
  const creditLabel = specialCount === 'electiva-prof' ? (creditDisplay ?? '2') : (creditDisplay ?? `${course.credits}`)
  const transitionLabel = transitionBadgeLabel(course)
  const badgeText = homologatedBy ? `Homologada con ${homologatedBy}` : scienceHomologatedBy ? `Cuenta como ${scienceHomologatedBy}` : replacedBy ? `Reemplazada por ${replacedBy}` : null
  const style = {
    '--m-color': status === 'locked' ? 'var(--m-gris-cinta)' : (areaAccent ?? 'var(--m-tinta-cinta)'),
    '--m-cinta-texto': status === 'locked' || !areaAccent ? '#fff' : bandTextColor(areaAccent),
  } as CSSProperties
  const notNeeded = Boolean(alternativeTakenBy) && !completed
  const checkLabel = completed ? `Desmarcar ${course.code}` : `Marcar ${course.code} como aprobada`

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onDetailClick()
    }
  }

  return (
    <div
      onClick={onDetailClick}
      onKeyDown={handleKeyDown}
      data-course-code={course.code}
      data-tour="tour-course-detail"
      role="button"
      tabIndex={0}
      aria-pressed={detailVisible}
      aria-label={`${course.code} ${course.name}. ${STATUS_LABELS[status]}`}
      title="Toca para ver el detalle"
      style={style}
      className={[
        'm-tarjeta m-curso m-fila-curso',
        completed ? 'hecha' : status === 'locked' ? 'bloq' : status === 'incomplete-electiva' ? 'pendiente' : '',
        course.transitionStatus === 'not-needed' || notNeeded ? 'no-necesaria' : '',
        detailVisible ? 'sel' : '',
        isDimmed ? 'atenuada' : '',
      ].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        className="m-cinta m-check"
        aria-label={checkLabel}
        aria-pressed={completed}
        title={checkLabel}
        onClick={event => { event.stopPropagation(); onClick() }}
        onKeyDown={event => event.stopPropagation()}
      >
        <span className="m-casilla" aria-hidden="true">{completed && <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}</span>
        {specialCount && <span className="m-sello">{specialCount === 'cle' ? 'CLE' : 'EP'}</span>}
        <span className="m-codigo">{course.code}</span>
        {course.isOptional && <span title="Materia opcional">?</span>}
        <CourseEditMarkBadge mark={editMark} />
        <small>{course.transitionStatus === 'not-needed' ? 'No necesaria' : `${creditLabel} cr`}</small>
      </button>
      <span className="m-cuerpo">
        <span className="m-nombre">{course.name}</span>
        {notNeeded && <small className="m-nota-curso">No es necesaria: ya viste {alternativeTakenBy}</small>}
        {transitionLabel && <small className="m-nota-curso" title={course.transitionNote}>{transitionLabel}</small>}
        {badgeText && <small className="m-nota-curso">{badgeText}</small>}
      </span>
    </div>
  )
}

export default memo(CourseListRow)
