'use client'

import { useEffect } from 'react'
import { Course, CurriculumConfig } from '@/lib/types'

type HomologationsCoursesModalProps = {
  additionalCourses: Course[]
  homologableCourses: Course[]
  completedCourses: Set<string>
  onCourseToggle: (courseCode: string) => void
  onHomologableToggle: (courseCode: string) => void
  onClose: () => void
  storageKey: string
  curriculumConfig?: CurriculumConfig
  isOldCurriculum?: boolean
  theme: 'light' | 'dark'
}

import { useTheme } from "@/lib/themeContext";

export default function HomologationsCoursesModal({
  additionalCourses,
  homologableCourses,
  completedCourses,
  onCourseToggle,
  onHomologableToggle,
  onClose,
  curriculumConfig,
  isOldCurriculum: isOldCurriculumProp,
}: Omit<HomologationsCoursesModalProps, 'theme'>) {
  const { theme } = useTheme();
  const isOldCurriculum = isOldCurriculumProp ?? curriculumConfig?.isOldCurriculum ?? false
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      }} className="mx-2 sm:mx-4 max-h-[90svh] w-full max-w-3xl overflow-y-auto rounded-xl p-4 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-2">
          <h2 style={{
            color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
          }} className="text-lg font-bold sm:text-2xl">
            Homologaciones y Cursos Adicionales
          </h2>
          <button
            onClick={onClose}
            style={{
              backgroundColor: theme === 'dark' ? '#dc2626' : '#ef4444',
              color: 'white',
            }}
            className="flex-shrink-0 h-8 w-8 items-center justify-center rounded-full font-bold text-lg shadow-md hover:opacity-90 transition flex"
            title="Cerrar"
          >
            ✕
          </button>
        </div>
        
        <div className="space-y-4">
          {additionalCourses.length > 0 && (
            <div style={{
              backgroundColor: theme === 'dark' ? 'rgba(124, 45, 18, 0.2)' : '#fef3c7',
              borderColor: theme === 'dark' ? '#92400e' : '#f59e0b',
            }} className="rounded-lg border-2 p-3 sm:p-4">
              <div className="mb-3 flex flex-col gap-1">
                <h3 style={{
                  color: theme === 'dark' ? '#fcd34d' : '#92400e',
                }} className="text-sm font-bold">Cursos adicionales</h3>
                <span style={{
                  color: theme === 'dark' ? '#fbbf24' : '#b45309',
                }} className="text-xs">Fuera del pensum</span>
              </div>
              <div className="space-y-2">
                {additionalCourses.map(course => {
                  const done = completedCourses.has(course.code)
                  return (
                    <div
                      key={course.code}
                      style={{
                        backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                        borderColor: theme === 'dark' ? '#78350f' : '#fde68a',
                      }}
                      className="flex flex-col items-stretch justify-between gap-2 rounded-lg border p-3 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div style={{
                          color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
                        }} className="truncate text-sm font-semibold">{course.name}</div>
                        <div style={{
                          color: theme === 'dark' ? '#94a3b8' : '#4b5563',
                        }} className="text-xs">
                          {course.code} · {course.credits} créditos
                        </div>
                      </div>
                      <button
                        onClick={() => onCourseToggle(course.code)}
                        style={{
                          backgroundColor: done 
                            ? (theme === 'dark' ? 'rgba(79, 70, 229, 0.2)' : '#e0e7ff')
                            : (theme === 'dark' ? '#f59e0b' : '#f59e0b'),
                          color: done 
                            ? (theme === 'dark' ? '#a5f3fc' : '#4f46e5')
                            : '#ffffff',
                          borderColor: done
                            ? (theme === 'dark' ? '#6366f1' : '#c7d2fe')
                            : 'transparent',
                        }}
                        className={`w-full flex-shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition border sm:w-auto ${done ? 'border' : ''}`}
                        aria-label={done ? 'Quitar homologación' : 'Homologar'}
                        title={done ? 'Quitar homologación' : 'Homologar'}
                      >
                        <span className="hidden sm:inline">{done ? 'Quitar homologación' : 'Homologar'}</span>
                        <span className="sm:hidden">{done ? '∅' : '→'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {isOldCurriculum && homologableCourses.length > 0 && (
            <div style={{
              backgroundColor: theme === 'dark' ? 'rgba(30, 58, 138, 0.2)' : '#eff6ff',
              borderColor: theme === 'dark' ? '#1e40af' : '#3b82f6',
            }} className="rounded-lg border-2 p-3 sm:p-4">
              <div className="mb-3 flex flex-col gap-1">
                <h3 style={{
                  color: theme === 'dark' ? '#93c5fd' : '#1e40af',
                }} className="text-sm font-bold">Materias homologables</h3>
                <span style={{
                  color: theme === 'dark' ? '#60a5fa' : '#1d4ed8',
                }} className="text-xs">Materias de referencia para homologación</span>
              </div>
              <div className="space-y-2">
                {homologableCourses.map(course => {
                  const done = completedCourses.has(course.code)
                  return (
                    <div
                      key={course.code}
                      style={{
                        backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                        borderColor: theme === 'dark' ? '#0c4a6e' : '#bfdbfe',
                      }}
                      className="flex flex-col items-stretch justify-between gap-2 rounded-lg border p-3 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div style={{
                          color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
                        }} className="truncate text-sm font-semibold">{course.name}</div>
                        <div style={{
                          color: theme === 'dark' ? '#94a3b8' : '#4b5563',
                        }} className="text-xs">
                          {course.code} · {course.credits} créditos
                        </div>
                      </div>
                      <button
                        onClick={() => onHomologableToggle(course.code)}
                        style={{
                          backgroundColor: done 
                            ? (theme === 'dark' ? 'rgba(79, 70, 229, 0.2)' : '#e0e7ff')
                            : (theme === 'dark' ? '#2563eb' : '#3b82f6'),
                          color: done 
                            ? (theme === 'dark' ? '#93c5fd' : '#1e40af')
                            : '#ffffff',
                          borderColor: done
                            ? (theme === 'dark' ? '#3b82f6' : '#c7d2fe')
                            : 'transparent',
                        }}
                        className={`w-full flex-shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition border sm:w-auto ${done ? 'border' : ''}`}
                        aria-label={done ? 'Quitar homologación' : 'Homologar'}
                        title={done ? 'Quitar homologación' : 'Homologar'}
                      >
                        <span className="hidden sm:inline">{done ? 'Quitar homologación' : 'Homologar'}</span>
                        <span className="sm:hidden">{done ? '∅' : '→'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            style={{
              backgroundColor: theme === 'dark' ? '#1e293b' : '#e5e7eb',
              color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
            }}
            className="w-full rounded-lg px-6 py-2 font-semibold transition-opacity hover:opacity-90 sm:w-auto"
            aria-label="Cerrar"
            title="Cerrar"
          >
            <span className="hidden sm:inline">Cerrar</span>
            <span className="sm:hidden">✕</span>
          </button>
        </div>
      </div>
    </div>
  )
}
