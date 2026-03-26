'use client'

import { useState, useMemo, useEffect } from 'react'
import { getOldEquivalents, type Homologations } from '@/lib/homologations'
import type { ReverseHomologationBehaviorConfig } from '@/lib/types'

type ReverseHomologationModalProps = {
  newCourseCode: string
  newCourseName: string
  onConfirm: (selectedOldCode: string) => void
  onClose: () => void
  completedCourses: Set<string>
  alreadyHomologated: Set<string> // Conjunto de cursos antiguos ya usados para homologacion
  homologationsData: Homologations
  reverseHomologationBehavior?: ReverseHomologationBehaviorConfig
  theme: 'light' | 'dark'
}

import { useTheme } from "@/lib/themeContext";

export default function ReverseHomologationModal({ 
  newCourseCode, 
  newCourseName,
  onConfirm, 
  onClose,
  completedCourses,
  alreadyHomologated,
  homologationsData,
  reverseHomologationBehavior,
}: Omit<ReverseHomologationModalProps, 'theme'>) {
  const { theme } = useTheme();
  const [selectedOldCode, setSelectedOldCode] = useState<string>('')
  const [selectedWildcardOption, setSelectedWildcardOption] = useState<string>('')
  const oldEquivalents = getOldEquivalents(homologationsData, newCourseCode)

  const selectedWildcardRule = selectedOldCode
    ? reverseHomologationBehavior?.wildcardRules?.[selectedOldCode]
    : undefined

  const isOptionCompleted = (optionCode: string) => completedCourses.has(optionCode)
  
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
    if (selectedWildcardRule && !selectedWildcardOption) {
      return
    }

    const finalCode = selectedWildcardRule ? selectedWildcardOption : selectedOldCode
    if (finalCode) {
      onConfirm(finalCode)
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
                const wildcardRule = reverseHomologationBehavior?.wildcardRules?.[oldCode]
                const isWildcard = Boolean(wildcardRule)
                return (
                <div key={oldCode}>
                  <label
                    className={`flex items-start p-4 border-2 rounded-lg transition-all ${unavailable && !isWildcard ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                    style={{
                      borderColor: selectedOldCode === oldCode 
                        ? (theme === 'dark' ? '#60a5fa' : '#3b82f6')
                        : unavailable && !isWildcard
                          ? (theme === 'dark' ? '#4b5563' : '#d1d5db')
                          : (theme === 'dark' ? '#475569' : '#bfdbfe'),
                      backgroundColor: selectedOldCode === oldCode 
                        ? (theme === 'dark' ? 'rgba(30, 58, 138, 0.3)' : '#dbeafe')
                        : unavailable && !isWildcard
                          ? (theme === 'dark' ? 'rgba(107, 114, 128, 0.2)' : '#f3f4f6')
                          : (theme === 'dark' ? 'rgba(30, 144, 255, 0.05)' : '#f0f9ff'),
                    }}
                  >
                    <input
                      type="radio"
                      name="oldCourse"
                      value={oldCode}
                      checked={selectedOldCode === oldCode}
                      onChange={(e) => {
                        setSelectedOldCode(e.target.value)
                        setSelectedWildcardOption('')
                      }}
                      disabled={unavailable && !isWildcard}
                      className={`mt-1 w-4 h-4 ${unavailable && !isWildcard ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    />
                    <div className="ml-3 flex-1">
                      <div style={{
                        color: unavailable && !isWildcard
                          ? (theme === 'dark' ? '#a1a5b0' : '#4b5563')
                          : (theme === 'dark' ? '#93c5fd' : '#1e3a8a'),
                      }} className="font-bold">{oldCode}</div>
                      <div style={{
                        color: unavailable && !isWildcard
                          ? (theme === 'dark' ? '#9ca3b8' : '#6b7280')
                          : (theme === 'dark' ? '#bfdbfe' : '#1e40af'),
                      }} className="text-sm mt-1">{getOldCourseName(oldCode)}</div>
                      {unavailable && !isWildcard && (
                        <div style={{
                          color: theme === 'dark' ? '#fcd34d' : '#92400e',
                        }} className="text-xs mt-2">⚠️ {reason}</div>
                      )}
                    </div>
                  </label>
                  
                  {selectedOldCode === oldCode && wildcardRule && (
                    <div style={{
                      backgroundColor: theme === 'dark' ? 'rgba(124, 58, 237, 0.1)' : '#f3e8ff',
                      borderColor: theme === 'dark' ? '#a78bfa' : '#d8b4fe',
                    }} className="mt-3 rounded-lg border p-3 sm:p-4">
                      <label style={{
                        color: theme === 'dark' ? '#f1f5f9' : '#374151',
                      }} className="block text-sm font-semibold mb-3">
                        {wildcardRule.promptLabel}
                      </label>
                      <div className="space-y-2">
                        {wildcardRule.options.map((option) => {
                          const isCompleted = isOptionCompleted(option.code)
                          return (
                            <label
                              key={option.code}
                              className={`flex items-center p-3 border rounded transition-all ${isCompleted ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                              style={{
                                borderColor: selectedWildcardOption === option.code
                                  ? (theme === 'dark' ? '#a78bfa' : '#c084fc')
                                  : (theme === 'dark' ? '#6b7280' : '#e5e7eb'),
                                backgroundColor: selectedWildcardOption === option.code
                                  ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.2)' : '#ede9fe')
                                  : (theme === 'dark' ? 'rgba(124, 58, 237, 0.05)' : '#faf5ff'),
                              }}
                            >
                              <input
                                type="radio"
                                name="wildcardOption"
                                value={option.code}
                                checked={selectedWildcardOption === option.code}
                                onChange={(e) => setSelectedWildcardOption(e.target.value)}
                                disabled={isCompleted}
                                className={`w-4 h-4 ${isCompleted ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                              />
                              <div className="ml-3 flex-1">
                                <div style={{
                                  color: isCompleted
                                    ? (theme === 'dark' ? '#9ca3b8' : '#6b7280')
                                    : (theme === 'dark' ? '#d8b4fe' : '#7e22ce'),
                                }} className="font-semibold">
                                  {option.name} ({option.code})
                                </div>
                                {isCompleted && (
                                  <div style={{
                                    color: theme === 'dark' ? '#fcd34d' : '#92400e',
                                  }} className="text-xs mt-1">
                                    ⚠️ Ya completada
                                  </div>
                                )}
                              </div>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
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
            disabled={!selectedOldCode || (!!selectedWildcardRule && !selectedWildcardOption)}
            style={{
              backgroundColor: (selectedOldCode && (!selectedWildcardRule || selectedWildcardOption))
                ? (theme === 'dark' ? '#2563eb' : '#2563eb')
                : (theme === 'dark' ? '#475569' : '#d1d5db'),
              color: (selectedOldCode && (!selectedWildcardRule || selectedWildcardOption))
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
