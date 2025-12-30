'use client'

import { useMemo, useState, useEffect } from 'react'
import CourseMap from '@/components/CourseMap'
import { buildIndexes } from '@/lib/graph'
import { getCurriculum, CurriculumVersion } from '@/lib/curriculum'

export default function HomePage() {
  const [curriculumVersion, setCurriculumVersion] = useState<CurriculumVersion | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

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
  if (!curriculumVersion) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="bg-white rounded-2xl shadow-2xl p-12 max-w-2xl w-full mx-4">
          <h1 className="text-4xl font-bold mb-4 text-gray-900 text-center">
            Radar de Prerrequisitos
          </h1>
          <p className="text-gray-600 text-center mb-8 text-lg">
            Selecciona tu pensum:
          </p>
          
          <div className="space-y-4">
            <button
              onClick={() => setCurriculumVersion('old')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              📚 Pensum Antiguo (antes de 2025-2)
            </button>
            
            <button
              onClick={() => setCurriculumVersion('2025')}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-6 px-8 rounded-xl shadow-lg transition-all duration-200 hover:scale-105 text-xl"
            >
              ✨ Pensum Nuevo (2025-2 en adelante)
            </button>
          </div>
          
          <p className="text-gray-500 text-sm text-center mt-8">
            💡 Los cursos completados se guardan por separado para cada pensum
          </p>
        </div>
      </div>
    )
  }

  // Show course map once curriculum is selected
  if (!indexes) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500 text-xl">Cargando pensum...</p>
      </div>
    )
  }

  return (
    <CourseMap indexes={indexes} curriculumVersion={curriculumVersion} onBack={() => setCurriculumVersion(null)} />
  )
}
