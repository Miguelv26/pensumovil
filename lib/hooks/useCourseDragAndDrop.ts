import { useCallback, useState } from 'react'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import type { Course, CurriculumConfig } from '@/lib/types'
import { canCourseMoveFreely } from '@/lib/curriculumConfig'

export type MoveValidationResult = {
  allowed: boolean
  prereqBlockers: string[]
  coreqBlockers: string[]
}

export type UseCourseDragAndDropDeps = {
  isDragEnabled: boolean
  semesterByCourse: Map<string, number>
  courseMap: Map<string, Course>
  laidOutCoursesBySemester: Record<number, Course[]>
  curriculumConfig?: CurriculumConfig
  canIgnorePrerequisitesForMovement: (course: Course) => boolean
  moveCourse: (courseCode: string, targetSemester: number, targetIndex: number) => void
}

/**
 * Agrupa toda la logica de arrastrar-y-soltar cursos entre semestres: el estado del
 * curso activo mientras se arrastra, la validacion de si un movimiento respeta
 * prerrequisitos/correquisitos, y los handlers de dnd-kit (onDragStart/onDragEnd).
 *
 * Extraido de CourseMap.tsx, donde vivia como ~75 lineas repartidas entre 5 piezas
 * (canMoveCourse, getSemester, handleDragStart, handleDragEnd, isDraggable).
 */
export function useCourseDragAndDrop(deps: UseCourseDragAndDropDeps) {
  const [activeDragId, setActiveDragId] = useState<string | null>(null)

  const getSemester = useCallback((code: string): number | null => {
    if (deps.semesterByCourse.has(code)) return deps.semesterByCourse.get(code) ?? null
    const course = deps.courseMap.get(code)
    if (typeof course?.semester === 'number' && !Number.isNaN(course.semester)) return course.semester
    return null
  }, [deps.semesterByCourse, deps.courseMap])

  const canMoveCourse = useCallback((course: Course, targetSemester: number): MoveValidationResult => {
    if (canCourseMoveFreely(course, deps.curriculumConfig) || deps.canIgnorePrerequisitesForMovement(course)) {
      return { allowed: true, prereqBlockers: [], coreqBlockers: [] }
    }

    const prereqData = course.prereq?.map(prereqCode => ({
      code: prereqCode,
      semester: getSemester(prereqCode) ?? 0,
    })) ?? []

    const coreqData = course.coreq?.map(coreqCode => ({
      code: coreqCode,
      semester: getSemester(coreqCode) ?? 0,
    })) ?? []

    const prereqBlockers = prereqData
      .filter(item => targetSemester <= item.semester)
      .map(item => item.code)

    const coreqBlockers = coreqData
      .filter(item => targetSemester < item.semester)
      .map(item => item.code)

    const allowed = prereqBlockers.length === 0 && coreqBlockers.length === 0

    return { allowed, prereqBlockers, coreqBlockers }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getSemester, deps.curriculumConfig, deps.canIgnorePrerequisitesForMovement])

  const handleDragStart = useCallback((event: DragStartEvent) => {
    if (!deps.isDragEnabled) return
    setActiveDragId(String(event.active.id))
  }, [deps.isDragEnabled])

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event

    // Limpiar estados visuales
    setActiveDragId(null)

    if (!deps.isDragEnabled || !over) return

    const activeId = String(active.id)
    const overId = String(over.id)

    if (overId === activeId) return

    const sourceSemester = deps.semesterByCourse.get(activeId)
    if (sourceSemester === undefined) return

    let targetSemester: number | undefined
    let targetIndex: number | undefined

    if (overId.startsWith('semester-')) {
      targetSemester = Number(overId.replace('semester-', ''))
      const targetList = deps.laidOutCoursesBySemester[targetSemester] ?? []
      targetIndex = targetList.length
    } else {
      targetSemester = deps.semesterByCourse.get(overId)
      if (targetSemester === undefined) return
      const targetList = deps.laidOutCoursesBySemester[targetSemester] ?? []
      const overIndex = targetList.findIndex(course => course.code === overId)
      targetIndex = overIndex >= 0 ? overIndex : targetList.length
    }

    if (targetSemester === undefined || targetIndex === undefined) return

    // Validar requisitos
    const activeCourse = deps.courseMap.get(activeId)
    const validation = activeCourse ? canMoveCourse(activeCourse, targetSemester) : { allowed: true, prereqBlockers: [], coreqBlockers: [] }

    if (!validation.allowed && activeCourse) {
      const formatList = (codes: string[]) => codes
        .map(code => {
          const c = deps.courseMap.get(code)
          return c ? `${c.code} - ${c.name}` : code
        })
        .join(', ')

      const parts: string[] = [`No puedes mover "${activeCourse.code}" al semestre ${targetSemester}.`]

      if (validation.prereqBlockers.length) {
        parts.push(`Debe ir después de: ${formatList(validation.prereqBlockers)}.`)
      }
      if (validation.coreqBlockers.length) {
        parts.push(`Debe ir al menos en el mismo semestre que: ${formatList(validation.coreqBlockers)}.`)
      }

      alert(parts.join(' '))
      return
    }

    deps.moveCourse(activeId, targetSemester, targetIndex)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps.isDragEnabled, deps.laidOutCoursesBySemester, deps.moveCourse, deps.semesterByCourse, deps.courseMap, canMoveCourse])

  // Escape o soltar fuera: sin esto activeDragId quedaba fijo y los semestres seguian marcados
  // como "Lleno" despues de cancelar el arrastre.
  const handleDragCancel = useCallback(() => setActiveDragId(null), [])

  const isDraggable = useCallback((course: Course) => {
    if (!course.code) return false
    // Todos pueden ser draggables ahora - la validación ocurre en handleDragEnd
    return true
  }, [])

  return {
    activeDragId,
    canMoveCourse,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    isDraggable,
  }
}