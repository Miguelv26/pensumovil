'use client'

import { useMemo } from 'react'
import CourseMap from '@/components/CourseMap'
import { buildIndexes } from '@/lib/graph'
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
}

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
      careerLabel={careerLabel}
      viewLabel={viewLabel}
      helpPanelId={helpPanelId}
      helpPanelRuleset={helpPanelRuleset}
      courses={dataset.courses}
      scienceElectivesData={scienceElectivesData}
      engineeringElectivesData={engineeringElectivesData}
      homologationsData={homologationsData}
      referenceNewCurriculumCourses={referenceNewCurriculumCourses}
      onBack={handleBack}
    />
  )
}
