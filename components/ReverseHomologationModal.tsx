'use client'

import { useState, useMemo, useEffect } from 'react'
import { getOldEquivalents } from '@/lib/homologations'
import homologationsData from '@/data/homologations.json'

type ReverseHomologationModalProps = {
  newCourseCode: string
  newCourseName: string
  onConfirm: (selectedOldCode: string) => void
  onClose: () => void
  alreadyHomologated: Set<string> // Set of old courses already used for homologation
  theme: 'light' | 'dark'
}

export default function ReverseHomologationModal({ 
  newCourseCode, 
  newCourseName,
  onConfirm, 
  onClose,
  alreadyHomologated,
  theme
}: ReverseHomologationModalProps) {
  const [selectedOldCode, setSelectedOldCode] = useState<string>('')
  const oldEquivalents = getOldEquivalents(newCourseCode)
  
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
  
  const getOldCourseName = (code: string) => 
    (homologationsData.oldCourseNames as Record<string, string>)?.[code] || code

  // Filter out old courses that are already used for other homologations
  const availableEquivalents = useMemo(() => {
    return oldEquivalents.filter(code => !alreadyHomologated.has(code))
  }, [oldEquivalents, alreadyHomologated])

  const handleConfirm = () => {
    if (selectedOldCode) {
      onConfirm(selectedOldCode)
    }
  }

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      }} className="rounded-xl shadow-2xl p-6 max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 style={{
          color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
        }} className="text-2xl font-bold mb-4">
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

          <p className="mb-3 font-semibold">Selecciona con qué materia del pensum viejo:</p>
          
          {availableEquivalents.length > 0 ? (
            <div className="space-y-2 mb-6">
              {availableEquivalents.map((oldCode) => (
                <label
                  key={oldCode}
                  className="flex items-start p-4 border-2 rounded-lg cursor-pointer transition-all"
                  style={{
                    borderColor: selectedOldCode === oldCode 
                      ? (theme === 'dark' ? '#60a5fa' : '#3b82f6')
                      : (theme === 'dark' ? '#475569' : '#bfdbfe'),
                    backgroundColor: selectedOldCode === oldCode 
                      ? (theme === 'dark' ? 'rgba(30, 58, 138, 0.3)' : '#dbeafe')
                      : (theme === 'dark' ? 'rgba(30, 144, 255, 0.05)' : '#f0f9ff'),
                  }}
                >
                  <input
                    type="radio"
                    name="oldCourse"
                    value={oldCode}
                    checked={selectedOldCode === oldCode}
                    onChange={(e) => setSelectedOldCode(e.target.value)}
                    className="mt-1 w-4 h-4 cursor-pointer"
                  />
                  <div className="ml-3 flex-1">
                    <div style={{
                      color: theme === 'dark' ? '#93c5fd' : '#1e3a8a',
                    }} className="font-bold">{oldCode}</div>
                    <div style={{
                      color: theme === 'dark' ? '#bfdbfe' : '#1e40af',
                    }} className="text-sm mt-1">{getOldCourseName(oldCode)}</div>
                  </div>
                </label>
              ))}
            </div>
          ) : oldEquivalents.length > 0 ? (
            <div className="mb-6">
              <p style={{
                color: theme === 'dark' ? '#fbbf24' : '#b45309',
              }} className="italic mb-4">Todas las materias equivalentes ya han sido homologadas para otras materias:</p>
              <div className="space-y-2">
                {oldEquivalents.map((oldCode) => (
                  <div
                    key={oldCode}
                    style={{
                      backgroundColor: theme === 'dark' ? 'rgba(107, 114, 128, 0.2)' : '#f3f4f6',
                      borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
                    }}
                    className="flex items-start p-4 border-2 rounded-lg opacity-60"
                  >
                    <div className="flex-1">
                      <div style={{
                        color: theme === 'dark' ? '#a1a5b0' : '#4b5563',
                      }} className="font-bold">{oldCode}</div>
                      <div style={{
                        color: theme === 'dark' ? '#9ca3b8' : '#6b7280',
                      }} className="text-sm mt-1">{getOldCourseName(oldCode)}</div>
                      <div style={{
                        color: theme === 'dark' ? '#fcd34d' : '#92400e',
                      }} className="text-xs mt-2">⚠️ Ya usada para otra homologación</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p style={{
              color: theme === 'dark' ? '#94a3b8' : '#6b7280',
            }} className="italic mb-6">No hay equivalencias registradas para este curso.</p>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            style={{
              backgroundColor: theme === 'dark' ? '#1e293b' : '#e5e7eb',
              color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
            }}
            className="px-6 py-2 rounded-lg transition-opacity hover:opacity-90"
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
            className="px-6 py-2 rounded-lg transition-opacity disabled:cursor-not-allowed hover:opacity-90"
          >
            Confirmar Homologación
          </button>
        </div>
      </div>
    </div>
  )
}
