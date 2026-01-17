'use client'

import { useMemo, useState, useEffect } from 'react'
import CourseMap from '@/components/CourseMap'
import HomologationsViewer from '@/components/HomologationsViewer'
import { buildIndexes } from '@/lib/graph'
import { getCurriculum, CurriculumVersion } from '@/lib/curriculum'
import Link from 'next/link'


type Props = {
  mode: 'coursemap' | 'homologations'
  curriculumVersion?: CurriculumVersion
  onBack?: () => void
  onBackHref?: string;
}

export default function PensumShell({ mode, curriculumVersion, onBack, onBackHref }: Props) {
  const [mounted, setMounted] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    setMounted(true)
    const storedTheme = typeof window !== 'undefined' ? localStorage.getItem('prereq-radar-theme') : null
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches

    const next = storedTheme === 'dark' || (!storedTheme && prefersDark) ? 'dark' : 'light'
    setTheme(next)

    if (next === 'dark') {
      document.documentElement.classList.add('theme-dark')
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('theme-dark')
      document.documentElement.classList.remove('dark')
    }
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)

    if (next === 'dark') {
      document.documentElement.classList.add('theme-dark')
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('theme-dark')
      document.documentElement.classList.remove('dark')
    }

    localStorage.setItem('prereq-radar-theme', next)
  }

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

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500 text-xl">Cargando...</p>
      </div>
    )
  }

  if (mode === 'homologations') {
    return (
      <div className="min-h-screen bg-gray-100 p-2 md:p-4 overflow-x-auto">
        <div className="flex items-center gap-2 mb-4">
          {onBackHref ? (
            <Link
              href={onBackHref}
              className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-3 md:px-4 text-sm md:text-base rounded-lg transition-all duration-200 inline-block"
            >
              ← Volver al menú
            </Link>
          ) : onBack ? (
            <button
              onClick={onBack}
              className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-3 md:px-4 text-sm md:text-base rounded-lg transition-all duration-200"
            >
              ← Volver al menú
            </button>
          ) : null}
        </div>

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

  return (
    <CourseMap
      indexes={indexes}
      curriculumVersion={curriculumVersion}
      courses={dataset.courses}
      onBack={(onBack || onBackHref) ? handleBack : undefined}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  )
}
