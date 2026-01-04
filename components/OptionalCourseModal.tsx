'use client'

import { Course } from '@/lib/types'
import { useState } from 'react'

type OptionalCourseModalProps = {
  course: Course
  otherCourse: Course | null
  availableCLEs: Course[]
  availableElectivas: Course[]
  availableCientificas: Course[]
  onChoice: (courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => void
  onClose: () => void
  theme: 'light' | 'dark'
}

export default function OptionalCourseModal({ course, otherCourse, availableCLEs, availableElectivas, availableCientificas, onChoice, onClose, theme }: OptionalCourseModalProps) {
  const [selectedOption, setSelectedOption] = useState<'regular' | 'electiva-prof' | 'cle' | 'cientifica' | null>(null)
  const [selectedReplacement, setSelectedReplacement] = useState<string>('')

  const handleConfirm = () => {
    if (!selectedOption) return
    
    if (selectedOption === 'regular') {
      onChoice(course.code, 'regular')
    } else if (selectedOption === 'cle' && selectedReplacement) {
      onChoice(course.code, 'cle', selectedReplacement)
    } else if (selectedOption === 'electiva-prof' && selectedReplacement) {
      onChoice(course.code, 'electiva-prof', selectedReplacement)
    } else if (selectedOption === 'cientifica' && selectedReplacement) {
      // For additional courses, they homologate the selected course
      onChoice(course.code, 'cle', selectedReplacement)
    }
    
    onClose()
  }

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      }} className="rounded-xl shadow-2xl p-8 max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 style={{
          color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
        }} className="text-2xl font-bold mb-4">
          ⚙️ ¿Cómo contar este curso?
        </h2>
        
        <div style={{
          color: theme === 'dark' ? '#e2e8f0' : '#374151',
        }} className="mb-6">
          <p className="mb-4">
            Has seleccionado:
          </p>
          <ul className="list-disc list-inside mb-4 space-y-2">
            <li className="font-semibold">{course.name} ({course.code})</li>
            {otherCourse && <li className="font-semibold">{otherCourse.name} ({otherCourse.code})</li>}
          </ul>
          <p className="mb-4">
            {course.optionalGroup === 'additional-courses' 
              ? 'Elige cómo homologar este curso (CLE o Electiva Científica):'
              : 'Elige cómo deseas contar este curso:'}
          </p>
        </div>

        <div className="space-y-3 mb-6">
          {/* Bolsa adicional (Precálculo): permite CLE o Electiva Científica */}
          {course.optionalGroup === 'additional-courses' ? (
            <>
              <div style={{
                borderColor: theme === 'dark' ? '#b45309' : '#fb923c',
              }} className="border-2 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('cientifica')
                    if (!selectedReplacement && availableCientificas.length > 0) {
                      setSelectedReplacement(availableCientificas[0].code)
                    }
                  }}
                  style={{
                    backgroundColor: selectedOption === 'cientifica' 
                      ? (theme === 'dark' ? 'rgba(217, 119, 6, 0.3)' : '#fed7aa')
                      : (theme === 'dark' ? 'rgba(217, 119, 6, 0.1)' : '#fef3c7'),
                    color: theme === 'dark' ? '#fcd34d' : '#92400e',
                  }}
                  className={`w-full p-4 text-left transition-colors`}
                >
                  <div className="font-bold">
                    Contar {course.name} como Electiva Científica
                  </div>
                  <div style={{
                    color: theme === 'dark' ? '#cbd5e1' : '#6b7280',
                  }} className="text-sm mt-1">
                    Contará como Electiva Científica ({course.credits} créditos)
                  </div>
                </button>
                
                {selectedOption === 'cientifica' && availableCientificas.length > 0 && (
                  <div style={{
                    backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.05)' : '#fef3c7',
                  }} className="px-4 pb-4">
                    <label style={{
                      color: theme === 'dark' ? '#f1f5f9' : '#374151',
                    }} className="block text-sm font-semibold mb-2">
                      Selecciona cuál reemplazar:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      style={{
                        backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                        color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
                        borderColor: theme === 'dark' ? '#b45309' : '#fb923c',
                      }}
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      {availableCientificas.map(cien => (
                        <option key={cien.code} value={cien.code}>
                          {cien.name} ({cien.code}) - {cien.credits} créditos
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div style={{
                borderColor: theme === 'dark' ? '#7c3aed' : '#d8b4fe',
              }} className="border-2 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('cle')
                    if (!selectedReplacement && availableCLEs.length > 0) {
                      setSelectedReplacement(availableCLEs[0].code)
                    }
                  }}
                  style={{
                    backgroundColor: selectedOption === 'cle' 
                      ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.3)' : '#e9d5ff')
                      : (theme === 'dark' ? 'rgba(124, 58, 237, 0.1)' : '#f3e8ff'),
                    color: theme === 'dark' ? '#d8b4fe' : '#7e22ce',
                  }}
                  className={`w-full p-4 text-left transition-colors`}
                >
                  <div className="font-bold">
                    Contar {course.name} como CLE
                  </div>
                  <div style={{
                    color: theme === 'dark' ? '#cbd5e1' : '#6b7280',
                  }} className="text-sm mt-1">
                    Contará como Curso de Libre Elección ({course.credits} créditos)
                  </div>
                </button>
                
                {selectedOption === 'cle' && availableCLEs.length > 0 && (
                  <div style={{
                    backgroundColor: theme === 'dark' ? 'rgba(124, 58, 237, 0.05)' : '#f3e8ff',
                  }} className="px-4 pb-4">
                    <label style={{
                      color: theme === 'dark' ? '#f1f5f9' : '#374151',
                    }} className="block text-sm font-semibold mb-2">
                      Reemplaza a:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      style={{
                        backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                        color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
                        borderColor: theme === 'dark' ? '#7c3aed' : '#d8b4fe',
                      }}
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {availableCLEs.map(cle => (
                        <option key={cle.code} value={cle.code}>
                          {cle.name} ({cle.code}) - {cle.credits} créditos
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Para otros cursos opcionales */}
              <div style={{
                borderColor: theme === 'dark' ? '#16a34a' : '#86efac',
              }} className="border-2 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('electiva-prof')
                    if (!selectedReplacement && availableElectivas.length > 0) {
                      setSelectedReplacement(availableElectivas[0].code)
                    }
                  }}
                  style={{
                    backgroundColor: selectedOption === 'electiva-prof' 
                      ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.3)' : '#dcfce7')
                      : (theme === 'dark' ? 'rgba(34, 197, 94, 0.1)' : '#f0fdf4'),
                    color: theme === 'dark' ? '#86efac' : '#166534',
                  }}
                  className={`w-full p-4 text-left transition-colors`}
                >
                  <div className="font-bold">
                    Contar {course.name} como Electiva Profesional
                  </div>
                  <div style={{
                    color: theme === 'dark' ? '#cbd5e1' : '#6b7280',
                  }} className="text-sm mt-1">
                    Solo 3 de {course.credits} créditos contarán para electiva profesional (faltará 1 crédito)
                  </div>
                </button>
                
                {selectedOption === 'electiva-prof' && availableElectivas.length > 0 && (
                  <div style={{
                    backgroundColor: theme === 'dark' ? 'rgba(34, 197, 94, 0.05)' : '#f0fdf4',
                  }} className="px-4 pb-4">
                    <label style={{
                      color: theme === 'dark' ? '#f1f5f9' : '#374151',
                    }} className="block text-sm font-semibold mb-2">
                      Reemplaza a:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      style={{
                        backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                        color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
                        borderColor: theme === 'dark' ? '#16a34a' : '#86efac',
                      }}
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      {availableElectivas.map(elec => (
                        <option key={elec.code} value={elec.code}>
                          {elec.name} ({elec.code}) - {elec.credits} créditos
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div style={{
                borderColor: theme === 'dark' ? '#7c3aed' : '#d8b4fe',
              }} className="border-2 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('cle')
                    if (!selectedReplacement && availableCLEs.length > 0) {
                      setSelectedReplacement(availableCLEs[0].code)
                    }
                  }}
                  style={{
                    backgroundColor: selectedOption === 'cle' 
                      ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.3)' : '#e9d5ff')
                      : (theme === 'dark' ? 'rgba(124, 58, 237, 0.1)' : '#f3e8ff'),
                    color: theme === 'dark' ? '#d8b4fe' : '#7e22ce',
                  }}
                  className={`w-full p-4 text-left transition-colors`}
                >
                  <div className="font-bold">
                    Contar {course.name} como CLE
                  </div>
                  <div style={{
                    color: theme === 'dark' ? '#cbd5e1' : '#6b7280',
                  }} className="text-sm mt-1">
                    Contará como Curso de Libre Elección ({course.credits} créditos)
                  </div>
                </button>
                
                {selectedOption === 'cle' && availableCLEs.length > 0 && (
                  <div style={{
                    backgroundColor: theme === 'dark' ? 'rgba(124, 58, 237, 0.05)' : '#f3e8ff',
                  }} className="px-4 pb-4">
                    <label style={{
                      color: theme === 'dark' ? '#f1f5f9' : '#374151',
                    }} className="block text-sm font-semibold mb-2">
                      Reemplaza a:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      style={{
                        backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                        color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
                        borderColor: theme === 'dark' ? '#7c3aed' : '#d8b4fe',
                      }}
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {availableCLEs.map(cle => (
                        <option key={cle.code} value={cle.code}>
                          {cle.name} ({cle.code}) - {cle.credits} créditos
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </>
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
            disabled={!selectedOption || ((selectedOption === 'cle' || selectedOption === 'electiva-prof' || selectedOption === 'cientifica') && !selectedReplacement)}
            style={{
              backgroundColor: selectedOption && (selectedOption === 'regular' || selectedReplacement) 
                ? (theme === 'dark' ? '#2563eb' : '#2563eb')
                : (theme === 'dark' ? '#475569' : '#d1d5db'),
              color: selectedOption && (selectedOption === 'regular' || selectedReplacement)
                ? '#ffffff'
                : (theme === 'dark' ? '#9ca3af' : '#6b7280'),
            }}
            className="px-6 py-2 rounded-lg transition-opacity disabled:cursor-not-allowed hover:opacity-90"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  )
}
