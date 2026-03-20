'use client'

import CourseMapContainer from '@/components/CourseMapContainer'
import HomologationsViewer from '@/components/HomologationsViewer'
import type { CoursesDataset, CurriculumConfig } from '@/lib/types'
import type { Homologations } from '@/lib/homologations'
import Link from 'next/link'
import HelpPanelIsis2025 from '@/components/help/HelpPanelIsis2025'
import HelpPanelIsisOld from '@/components/help/HelpPanelIsisOld'

type Props = {
  mode: 'coursemap' | 'homologations'
  dataset?: CoursesDataset
  homologationsData?: Homologations
  referenceNewCurriculumCourses?: CoursesDataset['courses']
  storageKey?: string
  curriculumConfig: CurriculumConfig
  onBackHref?: string
}

export default function PensumShell({ mode, dataset, homologationsData, referenceNewCurriculumCourses, storageKey, curriculumConfig, onBackHref }: Props) {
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
        <HomologationsViewer data={homologationsData} storageKey={storageKey} />
      </div>
    )
  }

  // Explicit config-driven help panel selection (no storageKey string inference).
  const reformedHelpPanel =
    curriculumConfig.helpPanel === 'isis-2025' ||
    curriculumConfig.helpPanel === 'isis-2026-2'
  
  return (
    <>
      <CourseMapContainer
        dataset={dataset}
        homologationsData={homologationsData}
        referenceNewCurriculumCourses={referenceNewCurriculumCourses}
        storageKey={storageKey}
        curriculumConfig={curriculumConfig}
        onBackHref={onBackHref}
      />
      {reformedHelpPanel ? <HelpPanelIsis2025 ruleset={curriculumConfig.ruleset === 'isis-2026-2' ? 'isis-2026-2' : 'isis-2025'} /> : <HelpPanelIsisOld />}
    </>
  )
}
