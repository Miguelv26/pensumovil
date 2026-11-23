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
  // Alto segun el contenido (codigo + nombre + insignias si las hay): antes era fijo (~100 px) y
  // dejaba aire vacio en casi todas las tarjetas.
  const sizeClass = compactMode
    ? (compactVariant === 'slightly-larger' ? 'min-h-[34px] px-1.5 py-1' : 'min-h-[30px] px-1.5 py-1')
    : 'min-h-[54px] px-1.5 py-1'
  const creditsLabel = course.transitionStatus === 'not-needed'
    ? null
    : `${specialCount === 'electiva-prof' ? '2' : (creditDisplay ?? `${course.credits}`)} cr`
  const transitionLabel = transitionBadgeLabel(course)
  const hasBadges = Boolean(transitionLabel || homologatedBy || scienceHomologatedBy || replacedBy || (dependencyKind === 'coreq' && dependencyAccent))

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
      className={`course-node relative flex ${course.transitionStatus === 'not-needed' ? 'opacity-55' : ''} ${sizeClass} ${isOverlay ? 'w-[160px]' : 'w-full'} flex-shrink-0 flex-col gap-0.5 overflow-hidden rounded-md transition-all ${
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

      {(() => {
        // El prerrequisito y la materia que se desbloquea ya se distinguen con el ring de card
        // completa (ver pathRingColor arriba) + las flechas del overlay de ruta, asi que no
        // necesitan ademas este stripe delgado: solo el correquisito directo lo sigue usando.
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

      {/* Fila 1: estado + codigo, creditos y boton de detalle. */}
      <div className="flex min-w-0 items-center gap-1 pl-1 text-[11px] font-semibold leading-tight" style={{ color: colors.text }}>
        {status === 'locked' && (
          <svg className="h-3 w-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-label="Bloqueada">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        )}
        {status === 'completed' && (
          <svg className="h-3 w-3 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-label="Completada">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        )}
        {specialCount && (
          <span
            className={`flex-shrink-0 rounded px-1 text-[9px] font-bold leading-[14px] text-white ${specialCount === 'cle' ? 'bg-purple-600' : 'bg-green-600'}`}
            title={specialCount === 'cle' ? 'Contado como CLE' : 'Contado como Electiva Profesional'}
          >
            {specialCount === 'cle' ? 'CLE' : 'ELEC'}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate font-bold tracking-tight">{course.code}</span>
        {creditsLabel && <span className="flex-shrink-0 tabular-nums opacity-80">{creditsLabel}</span>}
        {!compactMode && onDetailClick && (
          <button
            type="button"
            onClick={handleDetailClick}
            data-tour="tour-course-detail"
            aria-label={detailVisible ? 'Ocultar detalle de materia' : 'Detalle de materia'}
            aria-pressed={detailVisible}
            title={detailVisible ? 'Ocultar detalle de materia' : 'Ver detalle de materia'}
            className={`-my-0.5 -mr-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border transition ${
              detailVisible
                ? 'border-sky-500 bg-sky-500 text-white'
                : (theme === 'dark' ? 'border-current/40 bg-slate-950/30 hover:bg-slate-950/60' : 'border-current/30 bg-white/70 hover:bg-white')
            }`}
          >
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16v-4M12 8h.01" />
            </svg>
          </button>
        )}
      </div>

      {/* Fila 2: nombre (dos lineas). En las tarjetas agrupadas (CLE, electivas en pareja) basta el codigo. */}
      {!compactMode && (
        <p className="line-clamp-2 pl-1 text-[12px] font-semibold leading-[1.2]" style={{ color: colors.text }}>
          {course.name}
        </p>
      )}

      {/* Fila 3: insignias, solo si hay alguna. */}
      {hasBadges && (
        <div className="flex flex-wrap items-center gap-1 pl-1 pt-0.5">
          {dependencyKind === 'coreq' && dependencyAccent && (
            <span
              className="rounded px-1 text-[9px] font-bold uppercase leading-[14px] text-white"
              style={{ backgroundColor: dependencyAccent }}
              title="Es correquisito de la materia seleccionada"
            >
              Correq.
            </span>
          )}
          {transitionLabel && (
            <span
              className={`max-w-full truncate rounded px-1 text-[9px] font-bold uppercase leading-[14px] ${course.transitionStatus === 'not-needed' ? 'bg-slate-500/20' : 'bg-indigo-500 text-white'}`}
              style={course.transitionStatus === 'not-needed' ? { color: colors.text } : undefined}
              title={course.transitionNote}
            >
              {transitionLabel}
            </span>
          )}
          {homologatedBy && (
            <span className="max-w-full truncate rounded bg-blue-600 px-1 text-[9px] font-bold leading-[14px] text-white" title={`Homologado con ${homologatedBy}`}>
              ↔ {homologatedBy}
            </span>
          )}
          {!homologatedBy && scienceHomologatedBy && (
            <span className="max-w-full truncate rounded bg-orange-500 px-1 text-[9px] font-bold leading-[14px] text-white" title={`Electiva homologada con ${scienceHomologatedBy}`}>
              ↔ {scienceHomologatedBy}
            </span>
          )}
          {!homologatedBy && !scienceHomologatedBy && replacedBy && (
            <span className="max-w-full truncate rounded bg-orange-600 px-1 text-[9px] font-bold leading-[14px] text-white" title={`Reemplazado por ${replacedBy} (3/${course.credits} cr)`}>
              → {replacedBy} (3/{course.credits} cr)
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default memo(CourseNode)

