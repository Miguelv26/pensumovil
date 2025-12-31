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

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleResetData = () => {
    // Clear all localStorage entries
    const version: CurriculumVersion = '2025'
    localStorage.removeItem(`prereq-radar-completed-courses-${version}`)
    localStorage.removeItem(`prereq-radar-optional-choices-${version}`)
    localStorage.removeItem(`prereq-radar-homologations-${version}`)
    localStorage.removeItem(`prereq-radar-completed-courses-old`)
    localStorage.removeItem(`prereq-radar-optional-choices-old`)
    localStorage.removeItem(`prereq-radar-homologations-old`)
    setShowResetConfirm(false)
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
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-12 max-w-2xl w-full">
          <h1 className="text-4xl font-bold mb-4 text-gray-900 text-center">
            PensuMovil
          </h1>
          <p className="text-gray-600 text-center mb-8 text-lg">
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
              📚 Ver Pensum Antiguo (antes de 2025-2)
            </button>
            
            <button
              onClick={() => {
                setCurriculumVersion('2025')
                setViewMode('coursemap')
              }}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              ✨ Ver Pensum Nuevo (2025-2 en adelante)
            </button>

            <button
              onClick={() => setViewMode('homologations')}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              🔄 Ver Homologaciones entre Pensums
            </button>
          </div>
          
          <p className="text-gray-500 text-sm text-center mt-8">
            💡 Los cursos completados se guardan por separado para cada pensum
          </p>
          
          <div className="mt-6 pt-6 border-t">
            {showResetConfirm ? (
              <div className="space-y-3">
                <p className="text-red-600 font-semibold text-sm">¿Estás seguro? Se borrará todo el progreso.</p>
                <div className="flex gap-3">
                  <button
                    onClick={handleResetData}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-colors"
                  >
                    Sí, borrar todo
                  </button>
                  <button
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowResetConfirm(true)}
                className="w-full bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-colors"
              >
                🔄 Resetear todos los datos
              </button>
            )}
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
    <CourseMap indexes={indexes} curriculumVersion={curriculumVersion} courses={dataset.courses} onBack={() => setViewMode('selector')} />
  )
}
