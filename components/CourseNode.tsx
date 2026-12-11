'use client'

import { memo, useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Course, CourseStatus, CurriculumConfig } from '@/lib/types'
import { isElectiveLikeCourse } from '@/lib/services/optionalCoursesService'
import { CourseEditMarkBadge, useCourseEditMark, useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { transitionBadgeLabel } from '@/lib/generalEducationTransition'
import { bandTextColor } from '@/lib/catalogDisplay'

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
  // "Una de las dos": codigo de la pareja ya aprobada (esta se ve como no necesaria).
  alternativeTakenBy?: string
  onClick: () => void
  onDetailClick?: () => void
}

function CourseNode({ course, status, specialCount, creditDisplay, compact = false, compactVariant = 'default', replacedBy, homologatedBy, scienceHomologatedBy, curriculumConfig, draggable, isOverlay = false, isSelected = false, detailVisible = false, infoPanelOpen = false, dependencyKind = null, dependencyAccent, areaAccent, isDimmed = false, theme = 'light', alternativeTakenBy, onClick, onDetailClick }: Readonly<CourseNodeProps>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: course.code,
    disabled: !draggable,
  })

  const editMark = useCourseEditMark(course.code)
  const isEditing = useCurriculumEditsContext()?.isEditing ?? false
  const dragHandleProps = useMemo(() => (draggable ? { ...listeners, ...attributes } : {}), [draggable, listeners, attributes])

  // Cinta: gris si falta un prerrequisito; si no, el color del area (o el azul de la app si la
  // carrera no tiene areas). Aprobada: la misma cinta con ✓ y la tarjeta mas tenue.
  const bandColor = status === 'locked' ? 'var(--m-gris-cinta)' : (areaAccent ?? 'var(--m-tinta-cinta)')
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    '--m-color': bandColor,
    '--m-cinta-texto': status === 'locked' || !areaAccent ? '#fff' : bandTextColor(areaAccent),
  } as CSSProperties

  const compactMode = compact && !isOverlay
  const creditsLabel = course.transitionStatus === 'not-needed'
    ? null
    : `${specialCount === 'electiva-prof' ? (creditDisplay ?? '2') : (creditDisplay ?? `${course.credits}`)} cr`
  const transitionLabel = transitionBadgeLabel(course)
  const completed = status === 'completed'
  const notNeeded = Boolean(alternativeTakenBy) && !completed
  const notes = [
    notNeeded ? { text: `No es necesaria: ya viste ${alternativeTakenBy}`, title: 'Puedes marcarla igual: contaría como CLE o electiva' } : null,
    transitionLabel ? { text: transitionLabel, title: course.transitionNote } : null,
    homologatedBy ? { text: `Homologada con ${homologatedBy}`, title: undefined } : null,
    !homologatedBy && scienceHomologatedBy ? { text: `Cuenta como ${scienceHomologatedBy}`, title: undefined } : null,
    !homologatedBy && !scienceHomologatedBy && replacedBy ? { text: `Reemplazada por ${replacedBy} (3 de ${course.credits} cr)`, title: undefined } : null,
  ].filter((note): note is { text: string; title: string | undefined } => note !== null)

  // Al soltar una materia el navegador puede mandar un clic: no debe marcarla ni abrir su detalle.
  const dragEndedAtRef = useRef(0)
  const wasDraggingRef = useRef(false)
  useEffect(() => {
    if (wasDraggingRef.current && !isDragging) dragEndedAtRef.current = Date.now()
    wasDraggingRef.current = isDragging
  }, [isDragging])
  const justDropped = () => isDragging || Date.now() - dragEndedAtRef.current < 300

  // Clic en la tarjeta: abre o cierra su detalle. La cinta marca o desmarca.
  const openDetail = () => {
    if (justDropped()) return
    if (onDetailClick) onDetailClick()
    else onClick()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      openDetail()
    }
  }

  const stateClass = completed ? 'hecha' : status === 'locked' ? 'bloq' : status === 'incomplete-electiva' ? 'pendiente' : ''
  const checkLabel = completed ? `Desmarcar ${course.code}` : `Marcar ${course.code} como aprobada`

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        'course-node m-tarjeta m-curso',
        stateClass,
        course.transitionStatus === 'not-needed' || notNeeded ? 'no-necesaria' : '',
        compactMode ? 'compacta' : '',
        isOverlay ? 'fantasma' : 'w-full',
        isDragging ? 'hueco' : '',
        isOver ? 'encima' : '',
        isSelected && detailVisible ? 'sel' : '',
        dependencyKind === 'prereq' || dependencyKind === 'dependent' ? 'rel' : '',
        isDimmed ? 'atenuada' : '',
      ].filter(Boolean).join(' ')}
      onClick={openDetail}
      onKeyDown={handleKeyDown}
      data-dnd-draggable={draggable ? 'true' : 'false'}
      data-course-code={course.code}
      data-status={status}
      title={isEditing ? 'Haz clic para editar esta materia' : draggable ? 'Clic para ver el detalle; arrástrala para cambiarla de semestre' : 'Clic para ver el detalle'}
      role="button"
      tabIndex={0}
      aria-label={`${course.code} ${course.name}`}
      aria-pressed={detailVisible}
      {...dragHandleProps}
    >
      <CourseEditMarkBadge mark={editMark} className="absolute right-0.5 top-6 z-40" />

      {/* Toda la cinta marca o desmarca la materia; el resto de la tarjeta abre su detalle. */}
      {isOverlay ? (
        <span className="m-cinta">
        <span className="m-casilla" aria-hidden="true">{completed && <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}</span>
        {specialCount && (
          <span className="m-sello" title={specialCount === 'cle' ? 'Contado como CLE' : 'Contado como Electiva Profesional'}>
            {specialCount === 'cle' ? 'CLE' : 'EP'}
          </span>
        )}
        <span className="m-codigo">{course.code}</span>
        {course.isOptional && !isElectiveLikeCourse(course, curriculumConfig) && <span title="Materia opcional">?</span>}
        {creditsLabel && <small>{creditsLabel}</small>}
        </span>
      ) : (
        <button
          type="button"
          className="m-cinta m-check"
          aria-label={checkLabel}
          aria-pressed={completed}
          title={checkLabel}
          // Sin detener el pointerdown: tambien se arrastra desde la cinta (en las cajas de CLE y
          // electivas la tarjeta es solo cinta). Arrastrar empieza al mover 6 px, asi que un clic
          // quieto sigue marcando.
          onKeyDown={event => event.stopPropagation()}
          onClick={event => { event.stopPropagation(); if (!justDropped()) onClick() }}
        >
        <span className="m-casilla" aria-hidden="true">{completed && <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}</span>
        {specialCount && (
          <span className="m-sello" title={specialCount === 'cle' ? 'Contado como CLE' : 'Contado como Electiva Profesional'}>
            {specialCount === 'cle' ? 'CLE' : 'EP'}
          </span>
        )}
        <span className="m-codigo">{course.code}</span>
        {course.isOptional && !isElectiveLikeCourse(course, curriculumConfig) && <span title="Materia opcional">?</span>}
        {creditsLabel && <small>{creditsLabel}</small>}
        </button>
      )}

      {!compactMode && (
        <span className="m-cuerpo">
          <span className="m-nombre">{course.name}</span>
          {dependencyKind === 'coreq' && <small className="m-nota-curso">Correquisito de la seleccionada</small>}
          {notes.map(note => (
            <small key={note.text} className="m-nota-curso" title={note.title}>{note.text}</small>
          ))}
        </span>
      )}
    </div>
  )
}

export default memo(CourseNode)

