'use client'

import { useState, useEffect } from 'react'
import { getOldEquivalents, type Homologations } from '@/lib/homologations'

type HomologationModalProps = {
  newCourseCode: string
  newCourseName: string
  onConfirm: (selectedOldCode: string) => void
  onClose: () => void
  completedCourses: Set<string>
  alreadyHomologated: Set<string>
  homologationsData: Homologations
  theme: 'light' | 'dark'
}

import { useTheme } from "@/lib/themeContext";

export default function HomologationModal({ 
  newCourseCode, 
  newCourseName,
  onConfirm, 
  onClose,
  completedCourses,
  alreadyHomologated,
  homologationsData
}: Omit<HomologationModalProps, 'theme'>) {
  const { theme } = useTheme();
  const [selectedOldCode, setSelectedOldCode] = useState<string>('')
  const oldEquivalents = getOldEquivalents(homologationsData, newCourseCode)

  // Manejar tecla ESC para cerrar el modal
  useEffect(() => {
    const handleEscKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    
    window.addEventListener('keydown', handleEscKey)
    return () => window.removeEventListener('keydown', handleEscKey)
  }, [onClose])
  
  const getOldCourseName = (code: string) => 
    homologationsData.oldCourseNames?.[code] || code

  // Verificar si un curso no esta disponible
  const isUnavailable = (code: string) => 
    completedCourses.has(code) || alreadyHomologated.has(code)
  
  const getUnavailableReason = (code: string) => {
    if (completedCourses.has(code)) return 'Esta materia ya se vio o fue homologada por otra materia'
    if (alreadyHomologated.has(code)) return 'Ya usada para otra homologación'
    return ''
  }

  const handleConfirm = () => {
    if (selectedOldCode) {
      onConfirm(selectedOldCode)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      }} className="mx-2 sm:mx-4 max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-xl p-4 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <h2 style={{
          color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
        }} className="mb-4 text-xl font-bold sm:text-2xl">
          🔄 Homologar Curso
        </h2>
        
        <div style={{
          color: theme === 'dark' ? '#e2e8f0' : '#374151',
        }} className="mb-6">
          <p className="mb-4 font-semibold">Estás homologando:</p>
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(34, 197, 94, 0.1)' : '#f0fdf4',
            borderColor: theme === 'dark' ? '#22c55e' : '#86efac',
          }} className="p-3 border rounded-lg mb-6">
            <div style={{
              color: theme === 'dark' ? '#86efac' : '#166534',
            }} className="font-bold">{newCourseCode}</div>
            <div style={{
              color: theme === 'dark' ? '#bbf7d0' : '#22c55e',
            }} className="text-sm">{newCourseName}</div>
          </div>

          <p className="mb-3 font-semibold">Selecciona con qué curso equivalente:</p>
          
          {oldEquivalents.length > 0 ? (
            <div className="space-y-2 mb-6">
              {oldEquivalents.map((oldCode) => {
                const unavailable = isUnavailable(oldCode)
                const reason = getUnavailableReason(oldCode)
                return (
                <label
                  key={oldCode}
                  className={`flex items-start rounded-lg border-2 p-3 transition-all sm:p-4 ${unavailable ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                  style={{
                    borderColor: selectedOldCode === oldCode 
                      ? (theme === 'dark' ? '#60a5fa' : '#3b82f6')
                      : unavailable
                        ? (theme === 'dark' ? '#4b5563' : '#d1d5db')
                        : (theme === 'dark' ? '#475569' : '#bfdbfe'),
                    backgroundColor: selectedOldCode === oldCode 
                      ? (theme === 'dark' ? 'rgba(30, 58, 138, 0.3)' : '#dbeafe')
                      : unavailable
                        ? (theme === 'dark' ? 'rgba(107, 114, 128, 0.2)' : '#f3f4f6')
                        : (theme === 'dark' ? 'rgba(30, 144, 255, 0.05)' : '#f0f9ff'),
                  }}
                >
                  <input
                    type="radio"
                    name="oldCourse"
                    value={oldCode}
                    checked={selectedOldCode === oldCode}
                    onChange={(e) => setSelectedOldCode(e.target.value)}
                    disabled={unavailable}
                    className={`mt-1 w-4 h-4 ${unavailable ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  />
                  <div className="ml-3 flex-1">
                    <div style={{
                      color: unavailable
                        ? (theme === 'dark' ? '#a1a5b0' : '#4b5563')
                        : (theme === 'dark' ? '#93c5fd' : '#1e3a8a'),
                    }} className="font-bold">{oldCode}</div>
                    <div style={{
                      color: unavailable
                        ? (theme === 'dark' ? '#9ca3b8' : '#6b7280')
                        : (theme === 'dark' ? '#bfdbfe' : '#1e40af'),
                    }} className="text-sm mt-1">{getOldCourseName(oldCode)}</div>
                    {unavailable && (
                      <div style={{
                        color: theme === 'dark' ? '#fcd34d' : '#92400e',
                      }} className="text-xs mt-2">⚠️ {reason}</div>
                    )}
                  </div>
                </label>
              )})}
            </div>
          ) : (
            <p style={{
              color: theme === 'dark' ? '#94a3b8' : '#6b7280',
            }} className="italic mb-6">No hay equivalencias registradas para este curso.</p>
          )}
        </div>

        <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row sm:gap-3">
          <button
            onClick={onClose}
            style={{
              backgroundColor: theme === 'dark' ? '#1e293b' : '#e5e7eb',
              color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
            }}
            className="w-full rounded-lg px-6 py-2 transition-opacity hover:opacity-90 sm:w-auto"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedOldCode}
            style={{
              backgroundColor: selectedOldCode 
                ? (theme === 'dark' ? '#2563eb' : '#2563eb')
                : (theme === 'dark' ? '#475569' : '#d1d5db'),
              color: selectedOldCode 
                ? '#ffffff'
                : (theme === 'dark' ? '#9ca3af' : '#6b7280'),
            }}
            className="w-full rounded-lg px-6 py-2 transition-opacity disabled:cursor-not-allowed hover:opacity-90 sm:w-auto"
          >
            Confirmar Homologación
          </button>
        </div>
      </div>
    </div>
  )
}

