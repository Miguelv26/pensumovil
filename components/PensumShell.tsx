'use client'

import { useMemo } from 'react'
import CourseMap from '@/components/CourseMap'
import HomologationsViewer from '@/components/HomologationsViewer'
import { buildIndexes } from '@/lib/graph'
import type { CoursesDataset } from '@/lib/types'
import type { Homologations } from '@/lib/homologations'
import Link from 'next/link'
import HelpPanelIsis2025 from '@/components/help/HelpPanelIsis2025'
import HelpPanelIsisOld from '@/components/help/HelpPanelIsisOld'

type Props = {
  mode: 'coursemap' | 'homologations'
  dataset?: CoursesDataset
  homologationsData?: Homologations
  storageKey?: string
  onBackHref?: string
}

export default function PensumShell({ mode, dataset, homologationsData, storageKey, onBackHref }: Props) {
  const indexes = useMemo(() => (dataset ? buildIndexes(dataset.courses) : null), [dataset])

  if (mode === 'homologations') {
    return (
      <div className="min-h-screen bg-gray-100 p-4 overflow-x-auto">
        {onBackHref && (
          <Link
            href={onBackHref}
            className="fixed top-6 left-6 z-50 group flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 text-white font-bold shadow-lg transition-all duration-200 hover:scale-105 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
            style={{ textDecoration: 'none' }}
          >
            <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
            <span>Volver</span>
          </Link>
        )}
        <HomologationsViewer data={homologationsData} storageKey={storageKey} />
      </div>
    )
  }

  // coursemap
  if (!indexes || !dataset || !storageKey) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500 text-xl">Cargando pensum...</p>
      </div>
    )
  }

  const handleBack = onBackHref ? () => { window.location.href = onBackHref } : undefined

  // Determine which help panel to show based on storageKey
  const isNewCurriculum = storageKey.includes('nuevo')
  
  return (
    <>
      <CourseMap
        indexes={indexes}
        storageKey={storageKey}
        courses={dataset.courses}
        homologationsData={homologationsData}
        onBack={handleBack}
      />
      {isNewCurriculum ? <HelpPanelIsis2025 /> : <HelpPanelIsisOld />}
    </>
  )
}
