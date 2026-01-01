'use client'

import { useState, useEffect } from 'react'
import { getOldEquivalents } from '@/lib/homologations'
import homologationsData from '@/data/homologations.json'

type HomologationModalProps = {
  newCourseCode: string
  newCourseName: string
  onConfirm: (selectedOldCode: string) => void
  onClose: () => void
}

export default function HomologationModal({ 
  newCourseCode, 
  newCourseName,
  onConfirm, 
  onClose 
}: HomologationModalProps) {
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

  const handleConfirm = () => {
    if (selectedOldCode) {
      onConfirm(selectedOldCode)
    }
  }

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-bold mb-4 text-gray-800">
          🔄 Homologar Curso
        </h2>
        
        <div className="mb-6 text-gray-700">
          <p className="mb-4 font-semibold">Estás homologando:</p>
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg mb-6">
            <div className="font-bold text-green-900">{newCourseCode}</div>
            <div className="text-sm text-green-700">{newCourseName}</div>
          </div>

          <p className="mb-3 font-semibold">Selecciona con qué materia del pensum viejo:</p>
          
          {oldEquivalents.length > 0 ? (
            <div className="space-y-2 mb-6">
              {oldEquivalents.map((oldCode) => (
                <label
                  key={oldCode}
                  className="flex items-start p-4 bg-blue-50 border-2 rounded-lg cursor-pointer transition-all hover:bg-blue-100"
                  style={{
                    borderColor: selectedOldCode === oldCode ? '#3B82F6' : '#BFDBFE',
                    backgroundColor: selectedOldCode === oldCode ? '#DBEAFE' : '#F0F9FF',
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
                    <div className="font-bold text-blue-900">{oldCode}</div>
                    <div className="text-sm text-blue-700 mt-1">{getOldCourseName(oldCode)}</div>
                  </div>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 italic mb-6">No hay equivalencias registradas para este curso.</p>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedOldCode}
            className={`px-6 py-2 rounded-lg transition-colors ${
              selectedOldCode
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Confirmar Homologación
          </button>
        </div>
      </div>
    </div>
  )
}

