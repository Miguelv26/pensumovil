import { useCallback, useState } from 'react'
import type { Course } from '@/lib/types'
import type { useHomologationSync } from '@/lib/hooks/useHomologationSync'

export type UseCourseMapModalsDeps = {
  completedCourses: Set<string>
  setCompletedCourses: (value: Set<string>) => void
  applyHomologation: ReturnType<typeof useHomologationSync>['applyHomologation']
  resolveUnifiedCompletionCodes: (courseCode: string) => string[]
}

/**
 * Agrupa el estado y los handlers de los 4 modales de CourseMap: el modal de curso
 * adicional/complementario ("web-empresarial" etc.), el de homologación, el de
 * homologación inversa, y el panel de info de electivas. Antes eran 8 useState y 4
 * handlers dispersos entre otras ~90 piezas de estado del componente.
 *
 * No incluye el disparador del modal de curso adicional (`openAdditionalCourseModal`)
 * porque en CourseMap.tsx ese disparo vive dentro de handleCourseCardClick, que
 * depende de mucho más que solo estado de modales (completedCourses, optionalChoices,
 * storageKey, etc.) — ese handler se queda en CourseMap.tsx y usa los setters que este
 * hook expone.
 */
export function useCourseMapModals(deps: UseCourseMapModalsDeps) {
  const [showModal, setShowModal] = useState(false)
  const [modalCourse, setModalCourse] = useState<Course | null>(null)

  const [showHomologationModal, setShowHomologationModal] = useState(false)
  const [homologationCourse, setHomologationCourse] = useState<Course | null>(null)

  const [showReverseHomologationModal, setShowReverseHomologationModal] = useState(false)
  const [reverseHomologationCourse, setReverseHomologationCourse] = useState<Course | null>(null)

  const [showElectivasInfo, setShowElectivasInfo] = useState(false)

  const closeModal = useCallback(() => setShowModal(false), [])

  const closeHomologationModal = useCallback(() => {
    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [])

  const closeReverseHomologationModal = useCallback(() => {
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [])

  const handleHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!homologationCourse) return
    const extraCodes = deps.resolveUnifiedCompletionCodes(homologationCourse.code)
    const { newCompleted } = deps.applyHomologation(homologationCourse.code, selectedOldCode, deps.completedCourses, extraCodes)
    deps.setCompletedCourses(newCompleted)
    setShowHomologationModal(false)
    setHomologationCourse(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homologationCourse, deps])

  const handleReverseHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!reverseHomologationCourse) return
    const extraCodes = [...deps.resolveUnifiedCompletionCodes(reverseHomologationCourse.code), selectedOldCode]
    const { newCompleted } = deps.applyHomologation(reverseHomologationCourse.code, selectedOldCode, deps.completedCourses, extraCodes)
    deps.setCompletedCourses(newCompleted)
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reverseHomologationCourse, deps])

  return {
    // Modal de curso adicional/complementario
    showModal,
    modalCourse,
    setShowModal,
    setModalCourse,
    closeModal,

    // Modal de homologación
    showHomologationModal,
    homologationCourse,
    setShowHomologationModal,
    setHomologationCourse,
    closeHomologationModal,
    handleHomologationConfirm,

    // Modal de homologación inversa
    showReverseHomologationModal,
    reverseHomologationCourse,
    setShowReverseHomologationModal,
    setReverseHomologationCourse,
    closeReverseHomologationModal,
    handleReverseHomologationConfirm,

    // Panel de info de electivas
    showElectivasInfo,
    setShowElectivasInfo,
  }
}