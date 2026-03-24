'use client'

import { useMemo } from 'react'
import CourseMap from '@/components/CourseMap'
import { buildIndexes } from '@/lib/graph'
import type { CoursesDataset, CurriculumConfig, CurriculumRuleset } from '@/lib/types'
import type { Homologations } from '@/lib/homologations'

type CourseMapContainerProps = {
  dataset?: CoursesDataset
  homologationsData?: Homologations
  referenceNewCurriculumCourses?: CoursesDataset['courses']
  storageKey?: string
  curriculumConfig: CurriculumConfig
  helpPanelId?: string | null
  helpPanelRuleset?: CurriculumRuleset
  onBackHref?: string
}

export default function CourseMapContainer({
  dataset,
  homologationsData,
  referenceNewCurriculumCourses,
  storageKey,
  curriculumConfig,
  helpPanelId,
  helpPanelRuleset,
  onBackHref,
}: CourseMapContainerProps) {
  const indexes = useMemo(() => (dataset ? buildIndexes(dataset.courses) : null), [dataset])

  if (!indexes || !dataset || !storageKey) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100 px-4">
        <p className="text-center text-base text-gray-500 sm:text-xl">Cargando pensum...</p>
      </div>
    )
  }

  const handleBack = onBackHref ? () => { window.location.href = onBackHref } : undefined

  return (
    <CourseMap
      indexes={indexes}
      storageKey={storageKey}
      curriculumConfig={curriculumConfig}
      helpPanelId={helpPanelId}
      helpPanelRuleset={helpPanelRuleset}
      courses={dataset.courses}
      homologationsData={homologationsData}
      referenceNewCurriculumCourses={referenceNewCurriculumCourses}
      onBack={handleBack}
    />
  )
}
