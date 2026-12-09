'use client'

import { useState } from 'react'
import CourseMapContainer from '@/components/CourseMapContainer'
import { migrateLegacyProgress } from '@/lib/progressStorage'
import HomologationsViewer from '@/components/HomologationsViewer'
import type { CoursesDataset, CurriculumConfig } from '@/lib/types'
import type { Homologations } from '@/lib/homologations'
import type { ScienceElectivesDataset } from '@/lib/scienceElectives'
import type { EngineeringElectivesDataset } from '@/lib/engineeringElectives'
import type { CurriculumEditsBase } from '@/lib/curriculumEdits'
import Link from 'next/link'

type Props = {
  mode: 'coursemap' | 'homologations'
  dataset?: CoursesDataset
  scienceElectivesData?: ScienceElectivesDataset | null
  engineeringElectivesData?: EngineeringElectivesDataset | null
  homologationsData?: Homologations
  homologationsSourceViewLabel?: string
  homologationsTargetViewLabel?: string
  homologationsTitle?: string
  homologationsDescription?: string
  referenceNewCurriculumCourses?: CoursesDataset['courses']
  storageKey?: string
  curriculumConfig: CurriculumConfig
  careerLabel?: string
  viewLabel?: string
  onBackHref?: string
  editsBase?: CurriculumEditsBase
}

export default function PensumShell({
  mode,
  dataset,
  scienceElectivesData,
  engineeringElectivesData,
  homologationsData,
  homologationsSourceViewLabel,
  homologationsTargetViewLabel,
  homologationsTitle,
  homologationsDescription,
  referenceNewCurriculumCourses,
  storageKey,
  curriculumConfig,
  careerLabel,
  viewLabel,
  onBackHref,
  editsBase,
}: Props) {
  // Antes de que el mapa lea el almacenamiento: trae a la clave compartida el avance que una
  // version (Calculo o Precalculo) haya guardado con su propia clave. Va en el inicializador de
  // estado y no en un efecto porque los efectos de los hijos corren antes que los del padre.
  useState(() => {
    if (mode === 'coursemap' && storageKey) migrateLegacyProgress(storageKey)
    return null
  })

  if (mode === 'homologations') {
    return (
      <div className="min-h-screen bg-gray-100 p-2 sm:p-4 overflow-x-auto">
        {onBackHref && (
          <Link
            href={onBackHref}
            className="fixed top-3 left-3 z-50 group flex items-center gap-1.5 px-3 py-1.5 text-sm sm:top-6 sm:left-6 sm:gap-2 sm:px-5 sm:py-2 sm:text-base rounded-full bg-blue-600 text-white font-bold shadow-lg transition-all duration-200 hover:scale-105 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
            style={{ textDecoration: 'none' }}
          >
            <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
            <span className="hidden sm:inline">Volver</span>
          </Link>
        )}
        <HomologationsViewer
          data={homologationsData}
          storageKey={storageKey}
          sourceViewLabel={homologationsSourceViewLabel}
          targetViewLabel={homologationsTargetViewLabel}
          title={homologationsTitle}
          description={homologationsDescription}
        />
      </div>
    )
  }

  return (
    <>
      <CourseMapContainer
        dataset={dataset}
        scienceElectivesData={scienceElectivesData}
        engineeringElectivesData={engineeringElectivesData}
        homologationsData={homologationsData}
        referenceNewCurriculumCourses={referenceNewCurriculumCourses}
        storageKey={storageKey}
        curriculumConfig={curriculumConfig}
        careerLabel={careerLabel}
        viewLabel={viewLabel}
        helpPanelId={curriculumConfig.helpPanel}
        helpPanelRuleset={curriculumConfig.ruleset}
        onBackHref={onBackHref}
        editsBase={editsBase}
      />
    </>
  )
}
