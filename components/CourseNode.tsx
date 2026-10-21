'use client'

import { memo, useMemo, type CSSProperties } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Course, CourseStatus, CurriculumConfig } from '@/lib/types'
import { isElectiveLikeCourse } from '@/lib/services/optionalCoursesService'
import { CourseEditMarkBadge, useCourseEditMark, useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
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

type CourseNodeProps = {
  course: Course
  status: CourseStatus
  specialCount?: 'electiva-prof' | 'cle' | null
  creditDisplay?: string
  compact?: boolean
  compactVariant?: 'default' | 'slightly-larger'
  replacedBy?: string
  homologatedBy?: string
  scienceHomologatedBy?: string
  curriculumConfig?: CurriculumConfig
  draggable: boolean
  isOverlay?: boolean
  isSelected?: boolean
  detailVisible?: boolean
  infoPanelOpen?: boolean
  dependencyKind?: 'prereq' | 'dependent' | 'coreq' | null
  dependencyAccent?: string
  areaAccent?: string
  isDimmed?: boolean
  theme?: 'light' | 'dark'
  onClick: () => void
  onDetailClick?: () => void
}

function CourseNode({ course, status, specialCount, creditDisplay, compact = false, compactVariant = 'default', replacedBy, homologatedBy, scienceHomologatedBy, curriculumConfig, draggable, isOverlay = false, isSelected = false, detailVisible = false, infoPanelOpen = false, dependencyKind = null, dependencyAccent, areaAccent, isDimmed = false, theme = 'light', onClick, onDetailClick }: Readonly<CourseNodeProps>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: course.code,
    disabled: !draggable,
  })

  const editMark = useCourseEditMark(course.code)
  const isEditing = useCurriculumEditsContext()?.isEditing ?? false
  const colors = STATUS_COLORS[status]
  const dragHandleProps = useMemo(() => (draggable ? { ...listeners, ...attributes } : {}), [draggable, listeners, attributes])
  const showSelectionAura = isSelected && detailVisible
  // 'prereq' (ancestro requerido) y 'dependent' (se desbloquea con la seleccionada) comparten el
  // mismo tratamiento visual — ring de card completa —, solo cambia el color segun la direccion.
  const pathRingColor = dependencyKind === 'prereq'
    ? 'var(--path-ring)'
    : dependencyKind === 'dependent'
      ? 'var(--path-ring-dependent)'
      : null
  const pathGlowColor = dependencyKind === 'dependent' ? 'rgba(124, 58, 237, 0.35)' : 'rgba(245, 158, 11, 0.35)'

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: colors.bg,
    // Bloqueada: borde punteado + candado en vez de bajar la opacidad (que dejaba el texto ilegible).
    border: `2px ${status === 'locked' ? 'dashed' : 'solid'} ${colors.border}`,
    boxShadow: showSelectionAura
      ? '0 0 0 2px rgba(14, 165, 233, 0.98), 0 0 0 5px rgba(14, 165, 233, 0.25), 0 0 14px rgba(14, 165, 233, 0.28)'
      : isDragging
        ? '0 0 0 2px rgba(59, 130, 246, 0.85), 0 0 0 5px rgba(59, 130, 246, 0.2), 0 0 14px rgba(59, 130, 246, 0.3)'
        : pathRingColor
          ? `0 0 0 3px ${pathRingColor}, 0 0 10px ${pathGlowColor}`
          : '0 2px 5px rgba(15, 23, 42, 0.16)',
    // Con una ruta de prerrequisitos activa, las tarjetas fuera de la ruta se difuminan asi la
    // ruta resalta como un todo, y las lineas que la conectan pueden cruzarlas sin tapar nada
    // que en ese momento sea el foco de atencion.
    filter: isDimmed ? 'blur(1.5px)' : undefined,
    opacity: isDimmed ? 0.45 : undefined,
  }

  const selectedRingClass = showSelectionAura ? 'ring-0' : ''
  const compactMode = compact && !isOverlay
  const compactClass = compactVariant === 'slightly-larger'
    ? 'h-[47px] sm:h-[49px] p-1.5'
    : 'h-[43px] sm:h-[45px] p-1'
  const replacementCountedCredits = specialCount === 'electiva-prof' ? 2 : course.credits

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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!isDragging) {
        onClick()
      }
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`course-node relative flex ${course.transitionStatus === 'not-needed' ? 'opacity-55' : ''} ${compactMode ? compactClass : 'h-[104px] p-2 sm:h-[98px] sm:p-1.5'} ${isOverlay ? 'w-[138px] sm:w-[156px]' : 'w-full'} flex-shrink-0 flex-col gap-1 overflow-hidden rounded-md transition-all ${
        isDragging ? 'z-10 border-dashed opacity-50 scale-95 ring-2 ring-blue-500' : ''
      } ${isOver ? 'ring-1 ring-indigo-400' : ''} ${selectedRingClass} cursor-pointer`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      data-dnd-draggable={draggable ? 'true' : 'false'}
      data-course-code={course.code}
      title={isDragging ? 'Arrastrando... suelta para soltar' : isEditing ? 'Haz clic para editar esta materia' : draggable ? 'Haz clic para marcar/desmarcar, o arrastra para mover' : 'Haz clic para marcar/desmarcar como completada'}
      role="button"
      tabIndex={0}
      {...dragHandleProps}
    >
      <CourseEditMarkBadge mark={editMark} className="absolute right-0.5 top-0.5 z-40" />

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

      {(() => {
        // El prerrequisito y la materia que se desbloquea ya se distinguen con el ring de card
        // completa (ver pathRingColor arriba) + las flechas del overlay de ruta, asi que no
        // necesitan ademas este stripe delgado ni el badge de abajo — solo el correquisito
        // directo los sigue usando.
        const hasCoreqAccent = Boolean(dependencyKind === 'coreq' && dependencyAccent)
        const hasAreaAccent = Boolean(areaAccent)
        const showStripe = hasCoreqAccent || (hasAreaAccent && (!infoPanelOpen || Boolean(dependencyKind)))
        return showStripe ? (
          <span
            className="absolute left-0 top-0 z-20 h-full w-1 rounded-l-md"
            style={{ backgroundColor: hasCoreqAccent ? dependencyAccent : areaAccent }}
            aria-hidden="true"
          />
        ) : null
      })()}

      {dependencyKind === 'coreq' && dependencyAccent && (
        <span
          className="absolute bottom-1 left-2 z-40 flex h-5 w-5 items-center justify-center rounded text-[7px] font-bold uppercase text-white shadow-md"
          style={{ backgroundColor: dependencyAccent }}
          title="Es correquisito de la materia seleccionada"
        >
          Co
        </span>
      )}

      {homologatedBy && (
        <span
          className="absolute bottom-1 left-10 z-40 inline-flex min-h-[22px] w-[80px] max-w-[80px] items-center justify-center rounded-sm bg-blue-600 px-1 py-0.5 text-center text-[9px] font-bold leading-[1] text-white shadow-sm whitespace-normal break-words"
          title={`Homologado con ${homologatedBy}`}
        >
          <span>{homologatedBy}</span>
        </span>
      )}

      {!homologatedBy && scienceHomologatedBy && (
        <span
          className="absolute bottom-1 left-10 z-40 inline-flex min-h-[22px] w-[80px] max-w-[80px] items-center justify-center rounded-sm bg-orange-500 px-1 py-0.5 text-center text-[9px] font-bold leading-[1] text-white shadow-sm whitespace-normal break-words"
          title={`Electiva homologada con ${scienceHomologatedBy}`}
        >
          <span>{scienceHomologatedBy}</span>
        </span>
      )}

      {!homologatedBy && !scienceHomologatedBy && replacedBy && (
        <span
          className="absolute bottom-1 left-10 z-40 inline-flex min-h-[22px] w-[80px] max-w-[80px] items-center justify-center rounded-sm bg-orange-600 px-1 py-0.5 text-center text-[9px] font-bold leading-[1] text-white shadow-sm whitespace-normal break-words"
          title={`Reemplazado por ${replacedBy}`}
        >
          <span>
            {replacedBy}
            <br />
            (3/{`${course.credits}`} cr)
          </span>
        </span>
      )}

      <div className={`grid h-full pl-1 ${compactMode ? 'grid-rows-[auto_auto]' : 'grid-rows-[auto_minmax(0,1fr)_auto]'} gap-0.5 text-[11px] leading-[1.1] sm:text-[11px]`} style={{ color: colors.text }}>
        <p className="flex items-center gap-1 truncate text-[11px] font-bold leading-tight sm:text-[11px]" style={{ color: colors.text }}>
          {status === 'locked' && (
            <svg className="h-3 w-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-label="Bloqueada">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          )}
          <span className="truncate">{course.code}</span>
        </p>
        <p className={`${compactMode ? 'hidden' : 'line-clamp-2'} overflow-hidden text-[12px] font-semibold leading-tight`} style={{ color: colors.text }}>
          {course.name}
        </p>
        {/* Creditos, check y boton de detalle en una sola fila: deja espacio al nombre para 2 lineas. */}
        <div className="flex items-center justify-between gap-1 text-[11px] font-semibold sm:text-[11px]" style={{ color: colors.text }}>
          <span className="flex min-w-0 items-center gap-1">
            {course.transitionStatus !== 'not-needed' && <span>{specialCount === 'electiva-prof' ? '2' : (creditDisplay ?? `${course.credits}`)} cr</span>}
            {transitionBadgeLabel(course) && (
              <span
                className={`truncate rounded px-1 py-px text-[9px] font-bold uppercase ${course.transitionStatus === 'not-needed' ? 'bg-slate-500/20' : 'bg-indigo-500 text-white'}`}
                title={course.transitionNote}
              >
                {transitionBadgeLabel(course)}
              </span>
            )}
          </span>
          <span className="flex items-center gap-1">
            {status === 'completed' && (
              <span className="text-sm font-bold leading-none" style={{ color: colors.text }}>✓</span>
            )}
            {!compactMode && (
              <button
                type="button"
                onClick={handleDetailClick}
                data-tour="tour-course-detail"
                className="min-h-[34px] rounded-md border px-3 py-2 text-[11px] font-semibold leading-tight shadow-sm sm:min-h-0 sm:px-1.5 sm:py-0.5 sm:text-[9px]"
                style={{
                  borderColor: detailVisible ? 'rgba(14, 165, 233, 0.95)' : 'rgba(148, 163, 184, 0.9)',
                  background: detailVisible ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.95) 0%, rgba(2, 132, 199, 0.95) 100%)' : 'rgba(226, 232, 240, 0.92)',
                  color: detailVisible ? 'rgb(248, 250, 252)' : 'rgb(15, 23, 42)',
                }}
                title={detailVisible ? 'Ocultar detalle de materia' : 'Ver detalle de materia'}
              >
                {detailVisible ? 'Ocultar' : 'Detalle'}
              </button>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}

export default memo(CourseNode)

