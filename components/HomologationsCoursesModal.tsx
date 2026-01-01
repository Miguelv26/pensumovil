'use client'

import { useEffect } from 'react'
import { Course } from '@/lib/types'

type HomologationsCoursesModalProps = {
  additionalCourses: Course[]
  homologableCourses: Course[]
  completedCourses: Set<string>
  onCourseToggle: (courseCode: string) => void
  onHomologableToggle: (courseCode: string) => void
  onClose: () => void
}

export default function HomologationsCoursesModal({
  additionalCourses,
  homologableCourses,
  completedCourses,
  onCourseToggle,
  onHomologableToggle,
  onClose
}: HomologationsCoursesModalProps) {
  // Handle ESC key to close modal
  useEffect(() => {
    const handleEscKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    
    window.addEventListener('keydown', handleEscKey)
    return () => window.removeEventListener('keydown', handleEscKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-3xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800">
            Homologaciones y Cursos Adicionales
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
            title="Cerrar"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="space-y-4">
          {additionalCourses.length > 0 && (
            <div className="rounded-lg border-2 border-orange-200 bg-orange-50 p-4">
              <div className="mb-3 flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                <h3 className="text-sm font-bold text-orange-900">Cursos adicionales</h3>
                <span className="text-xs text-orange-700">Fuera del pensum</span>
              </div>
              <div className="space-y-2">
                {additionalCourses.map(course => {
                  const done = completedCourses.has(course.code)
                  return (
                    <div
                      key={course.code}
                      className="flex items-center justify-between gap-2 rounded-lg border border-orange-100 bg-white p-3 shadow-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-gray-800">{course.name}</div>
                        <div className="text-xs text-gray-600">
                          {course.code} · {course.credits} créditos
                        </div>
                      </div>
                      <button
                        onClick={() => onCourseToggle(course.code)}
                        className={`flex-shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition ${
                          done
                            ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            : 'bg-orange-500 text-white hover:bg-orange-600'
                        }`}
                      >
                        {done ? 'Quitar homologación' : 'Homologar'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {homologableCourses.length > 0 && (
            <div className="rounded-lg border-2 border-blue-200 bg-blue-50 p-4">
              <div className="mb-3 flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                <h3 className="text-sm font-bold text-blue-900">Materias homologables</h3>
                <span className="text-xs text-blue-700">Materias del pensum nuevo</span>
              </div>
              <div className="space-y-2">
                {homologableCourses.map(course => {
                  const done = completedCourses.has(course.code)
                  return (
                    <div
                      key={course.code}
                      className="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-white p-3 shadow-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-gray-800">{course.name}</div>
                        <div className="text-xs text-gray-600">
                          {course.code} · {course.credits} créditos
                        </div>
                      </div>
                      <button
                        onClick={() => onHomologableToggle(course.code)}
                        className={`flex-shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition ${
                          done
                            ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {done ? 'Quitar homologación' : 'Homologar'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors font-semibold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
