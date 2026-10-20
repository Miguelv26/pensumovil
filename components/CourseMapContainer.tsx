'use client'

import { useCallback, useMemo, useState } from 'react'
import CourseMap from '@/components/CourseMap'
import ProposeEditsModal from '@/components/course-map/ProposeEditsModal'
import { buildIndexes } from '@/lib/graph'
import { applyCurriculumEdits, findEditIssues, resolveOriginalCode, type CurriculumEdits, type CurriculumEditsBase, type EditableCourseFields } from '@/lib/curriculumEdits'
import { CurriculumEditsProvider, type CurriculumEditsContextValue } from '@/lib/curriculumEditsContext'
import { useCurriculumEdits } from '@/lib/hooks/useCurriculumEdits'
import type { CoursesDataset, CurriculumConfig, CurriculumRuleset } from '@/lib/types'
import type { Homologations } from '@/lib/homologations'
import type { ScienceElectivesDataset } from '@/lib/scienceElectives'
import type { EngineeringElectivesDataset } from '@/lib/engineeringElectives'

type CourseMapContainerProps = {
  dataset?: CoursesDataset
  scienceElectivesData?: ScienceElectivesDataset | null
  engineeringElectivesData?: EngineeringElectivesDataset | null
  homologationsData?: Homologations
  referenceNewCurriculumCourses?: CoursesDataset['courses']
  storageKey?: string
  curriculumConfig: CurriculumConfig
  careerLabel?: string
  viewLabel?: string
  helpPanelId?: string | null
  helpPanelRuleset?: CurriculumRuleset
  onBackHref?: string
  editsBase?: CurriculumEditsBase
}

const EMPTY_COURSES: CoursesDataset['courses'] = []

export default function CourseMapContainer({
  dataset,
  scienceElectivesData,
  engineeringElectivesData,
  homologationsData,
  referenceNewCurriculumCourses,
  storageKey,
  curriculumConfig,
  careerLabel,
  viewLabel,
  helpPanelId,
  helpPanelRuleset,
  onBackHref,
  editsBase,
}: CourseMapContainerProps) {
  const officialCourses = dataset?.courses ?? EMPTY_COURSES
  const base = useMemo<CurriculumEditsBase>(
    () => editsBase ?? { faculty: 'local', career: 'local', view: curriculumConfig.viewId || 'local' },
    [editsBase, curriculumConfig.viewId],
  )
  const { edits, ready, updateCourse, addCourse, removeCourse, revertCourse, resetAll } = useCurriculumEdits(storageKey ?? '', base, officialCourses)
  const [isEditing, setEditing] = useState(false)
  const [showProposal, setShowProposal] = useState(false)
  const [lastRename, setLastRename] = useState<CurriculumEditsContextValue['lastRename']>(null)

  const { courses: editedCourses, skipped } = useMemo(() => applyCurriculumEdits(officialCourses, edits), [officialCourses, edits])
  const indexes = useMemo(() => (dataset ? buildIndexes(editedCourses) : null), [dataset, editedCourses])

  const previewIssues = useCallback(
    (candidate: CurriculumEdits) => findEditIssues(applyCurriculumEdits(officialCourses, candidate).courses, officialCourses),
    [officialCourses],
  )

  const notifyRename = useCallback((from: string, to: string) => {
    if (from !== to) setLastRename(previous => ({ from, to, id: (previous?.id ?? 0) + 1 }))
  }, [])
  const updateCourseWithRename = useCallback((code: string, patch: Partial<EditableCourseFields>) => {
    updateCourse(code, patch)
    if (patch.code) notifyRename(code, patch.code)
  }, [updateCourse, notifyRename])
  const revertCourseWithRename = useCallback((code: string) => {
    revertCourse(code)
    notifyRename(code, resolveOriginalCode(edits, code))
  }, [revertCourse, notifyRename, edits])

  const editsContextValue = useMemo<CurriculumEditsContextValue>(() => ({
    officialCourses,
    editedCourses,
    edits,
    skipped,
    isEditing,
    setEditing,
    previewIssues,
    updateCourse: updateCourseWithRename,
    addCourse,
    removeCourse,
    revertCourse: revertCourseWithRename,
    resetAll,
    openProposal: () => setShowProposal(true),
    lastRename,
  }), [officialCourses, editedCourses, edits, skipped, isEditing, previewIssues, updateCourseWithRename, addCourse, removeCourse, revertCourseWithRename, resetAll, lastRename])

  // Hasta leer las ediciones de localStorage no se monta el mapa: useCourseLayout limpia el layout
  // guardado contra los codigos presentes, y perderia las posiciones de los cursos agregados.
  if (!indexes || !dataset || !storageKey || !ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100 px-4">
        <p className="text-center text-base text-gray-500 sm:text-xl">Cargando pensum...</p>
      </div>
    )
  }

  const handleBack = onBackHref ? () => { window.location.href = onBackHref } : undefined

  return (
    <CurriculumEditsProvider value={editsContextValue}>
    <CourseMap
      indexes={indexes}
      storageKey={storageKey}
      curriculumConfig={curriculumConfig}
      careerLabel={careerLabel}
      viewLabel={viewLabel}
      helpPanelId={helpPanelId}
      helpPanelRuleset={helpPanelRuleset}
      courses={editedCourses}
      scienceElectivesData={scienceElectivesData}
      engineeringElectivesData={engineeringElectivesData}
      homologationsData={homologationsData}
      referenceNewCurriculumCourses={referenceNewCurriculumCourses}
      onBack={handleBack}
    />
    {showProposal && (
      <ProposeEditsModal careerLabel={careerLabel} viewLabel={viewLabel} onClose={() => setShowProposal(false)} />
    )}
    </CurriculumEditsProvider>
  )
}
