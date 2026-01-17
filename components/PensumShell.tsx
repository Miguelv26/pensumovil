'use client'

import { useMemo, useState, useEffect } from 'react'
import CourseMap from '@/components/CourseMap'
import HomologationsViewer from '@/components/HomologationsViewer'
import { buildIndexes } from '@/lib/graph'
import { getCurriculum, CurriculumVersion } from '@/lib/curriculum'
import Link from 'next/link'
import HelpPanelIsis2025 from '@/components/help/HelpPanelIsis2025'
import HelpPanelIsisOld from '@/components/help/HelpPanelIsisOld'


type Props = {
  mode: 'coursemap' | 'homologations'
  curriculumVersion?: CurriculumVersion
  onBack?: () => void
  onBackHref?: string;
}

export default function PensumShell({ mode, curriculumVersion, onBack, onBackHref }: Props) {


  const handleResetData = () => {
    if (
      !confirm(
        '¿Estás seguro de que deseas restablecer TODOS los datos? Se perderán todos tus cursos completados, homologaciones y el orden personalizado.'
      )
    ) {
      return
    }

    const version: CurriculumVersion = '2025'
    localStorage.removeItem(`prereq-radar-completed-courses-${version}`)
    localStorage.removeItem(`prereq-radar-optional-choices-${version}`)
    localStorage.removeItem(`prereq-radar-homologations-${version}`)
    localStorage.removeItem(`prereq-radar-completed-courses-old`)
    localStorage.removeItem(`prereq-radar-optional-choices-old`)
    localStorage.removeItem(`prereq-radar-homologations-old`)
    localStorage.removeItem(`prereq-radar-layout-courses-old`)
    localStorage.removeItem(`prereq-radar-layout-courses-2025`)
    window.location.reload()
  }

  const dataset = useMemo(() => (curriculumVersion ? getCurriculum(curriculumVersion) : null), [curriculumVersion])
  const indexes = useMemo(() => (dataset ? buildIndexes(dataset.courses) : null), [dataset])


  if (mode === 'homologations') {
    return (
      <div className="min-h-screen bg-gray-100 p-4 overflow-x-auto">
        {(onBackHref || onBack) && (
          <div>
            {onBackHref ? (
              <Link
                href={onBackHref}
                className="fixed top-6 left-6 z-50 group flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 text-white font-bold shadow-lg transition-all duration-200 hover:scale-105 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
                style={{ textDecoration: 'none' }}
              >
                <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
                <span>Volver</span>
              </Link>
            ) : (
              <button
                onClick={onBack}
                className="fixed top-6 left-6 z-50 group flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 text-white font-bold shadow-lg transition-all duration-200 hover:scale-105 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
                style={{ textDecoration: 'none' }}
              >
                <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
                <span>Volver</span>
              </button>
            )}
          </div>
        )}
        <HomologationsViewer />
      </div>
    )
  }

  // coursemap
  if (!indexes || !curriculumVersion || !dataset) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500 text-xl">Cargando pensum...</p>
      </div>
    )
  }
  const handleBack = () => {
    if (onBack) return onBack();
    if (onBackHref) window.location.href = onBackHref;
  };

  // Render HelpPanel only in coursemap mode
  return (
    <>
      <CourseMap
        indexes={indexes}
        curriculumVersion={curriculumVersion}
        courses={dataset.courses}
        onBack={(onBack || onBackHref) ? handleBack : undefined}
        // ...existing code...
      />
      {curriculumVersion === '2025' ? <HelpPanelIsis2025 /> : <HelpPanelIsisOld />}
    </>
  )
}
