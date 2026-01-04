'use client'

import { useMemo, useState, useEffect } from 'react'
import CourseMap from '@/components/CourseMap'
import HomologationsViewer from '@/components/HomologationsViewer'
import { buildIndexes } from '@/lib/graph'
import { getCurriculum, CurriculumVersion } from '@/lib/curriculum'

type ViewMode = 'selector' | 'coursemap' | 'homologations'

export default function HomePage() {
  const [curriculumVersion, setCurriculumVersion] = useState<CurriculumVersion | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('selector')
  const [mounted, setMounted] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    setMounted(true)
    const storedTheme = typeof window !== 'undefined' ? localStorage.getItem('prereq-radar-theme') : null
    const prefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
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
    if (!confirm('¿Estás seguro de que deseas restablecer TODOS los datos? Se perderán todos tus cursos completados, homologaciones y el orden personalizado.')) {
      return
    }
    
    // Clear all localStorage entries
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

  const dataset = useMemo(() => curriculumVersion ? getCurriculum(curriculumVersion) : null, [curriculumVersion])
  const indexes = useMemo(() => dataset ? buildIndexes(dataset.courses) : null, [dataset])

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500 text-xl">Cargando...</p>
      </div>
    )
  }

  // Show curriculum selector if not selected yet
  if (viewMode === 'selector') {
    return (
      <div className="menu-hero flex items-center justify-center min-h-[100svh] p-4">
        <button
          onClick={toggleTheme}
          className={`fixed top-4 right-4 z-40 flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold shadow transition border
            ${theme === 'dark'
              ? 'bg-slate-900 border-slate-700 text-amber-200 hover:bg-slate-800'
              : 'bg-white/80 border-slate-300 text-slate-700 hover:bg-slate-100'}`}
          title="Cambiar tema claro/oscuro"
        >
          {theme === 'dark' ? (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.36 6.36-1.42-1.42M8.05 8.05 6.64 6.64m10.72 0-1.41 1.41M8.05 15.95 6.64 17.36" />
            </svg>
          ) : (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
        </button>
        <div className="menu-card rounded-2xl shadow-2xl p-12 max-w-2xl w-full">
          <h1 className="menu-logo text-4xl font-bold mb-4 text-center">
            PensuMovil
          </h1>
          <p className="text-white-600 text-center mb-8 text-lg">
            ¿Qué deseas hacer?
          </p>
          
          <div className="space-y-4">
            <button
              onClick={() => {
                setCurriculumVersion('old')
                setViewMode('coursemap')
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              Ver Pensum Antiguo (antes de 2025-2)
            </button>
            
            <button
              onClick={() => {
                setCurriculumVersion('2025')
                setViewMode('coursemap')
              }}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              Ver Pensum Nuevo (2025-2 en adelante)
            </button>

            <button
              onClick={() => setViewMode('homologations')}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              Ver Homologaciones entre Pensums
            </button>
          </div>
          
          
          <div className="mt-6 pt-6 border-t">
            <button
              onClick={handleResetData}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-colors"
            >
              Restablecer todo
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Show homologations viewer
  if (viewMode === 'homologations') {
    return (
      <div className="min-h-screen bg-gray-100 p-2 md:p-4 overflow-x-auto">
        <button
          onClick={() => setViewMode('selector')}
          className="mb-4 md:mb-6 bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-3 md:px-4 text-sm md:text-base rounded-lg transition-all duration-200"
        >
          ← Volver al menú
        </button>
        <HomologationsViewer />
      </div>
    )
  }

  // Show course map once curriculum is selected
  if (!indexes || !curriculumVersion || !dataset) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500 text-xl">Cargando pensum...</p>
      </div>
    )
  }

  return (
    <CourseMap
      indexes={indexes}
      curriculumVersion={curriculumVersion}
      courses={dataset.courses}
      onBack={() => setViewMode('selector')}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  )
}
