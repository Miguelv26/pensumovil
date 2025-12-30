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
}

export default function OptionalCourseModal({ course, otherCourse, availableCLEs, availableElectivas, availableCientificas, onChoice, onClose }: OptionalCourseModalProps) {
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-bold mb-4 text-gray-800">
          ⚙️ ¿Cómo contar este curso?
        </h2>
        
        <div className="mb-6 text-gray-700">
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
              <div className="border-2 border-orange-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('cientifica')
                    if (!selectedReplacement && availableCientificas.length > 0) {
                      setSelectedReplacement(availableCientificas[0].code)
                    }
                  }}
                  className={`w-full p-4 text-left transition-colors ${
                    selectedOption === 'cientifica' 
                      ? 'bg-orange-100' 
                      : 'bg-orange-50 hover:bg-orange-100'
                  }`}
                >
                  <div className="font-bold text-orange-800">
                    Contar {course.name} como Electiva Científica
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Contará como Electiva Científica ({course.credits} créditos)
                  </div>
                </button>
                
                {selectedOption === 'cientifica' && availableCientificas.length > 0 && (
                  <div className="px-4 pb-4 bg-orange-50">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Selecciona cuál reemplazar:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      className="w-full p-2 border border-orange-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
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

              <div className="border-2 border-purple-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('cle')
                    if (!selectedReplacement && availableCLEs.length > 0) {
                      setSelectedReplacement(availableCLEs[0].code)
                    }
                  }}
                  className={`w-full p-4 text-left transition-colors ${
                    selectedOption === 'cle' 
                      ? 'bg-purple-100' 
                      : 'bg-purple-50 hover:bg-purple-100'
                  }`}
                >
                  <div className="font-bold text-purple-800">
                    Contar {course.name} como CLE
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Contará como Curso de Libre Elección ({course.credits} créditos)
                  </div>
                </button>
                
                {selectedOption === 'cle' && availableCLEs.length > 0 && (
                  <div className="px-4 pb-4 bg-purple-50">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Reemplaza a:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      className="w-full p-2 border border-purple-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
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
              <div className="border-2 border-green-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('electiva-prof')
                    if (!selectedReplacement && availableElectivas.length > 0) {
                      setSelectedReplacement(availableElectivas[0].code)
                    }
                  }}
                  className={`w-full p-4 text-left transition-colors ${
                    selectedOption === 'electiva-prof' 
                      ? 'bg-green-100' 
                      : 'bg-green-50 hover:bg-green-100'
                  }`}
                >
                  <div className="font-bold text-green-800">
                    Contar {course.name} como Electiva Profesional
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Solo 3 de {course.credits} créditos contarán para electiva profesional (faltará 1 crédito)
                  </div>
                </button>
                
                {selectedOption === 'electiva-prof' && availableElectivas.length > 0 && (
                  <div className="px-4 pb-4 bg-green-50">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Reemplaza a:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      className="w-full p-2 border border-green-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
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

              <div className="border-2 border-purple-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => {
                    setSelectedOption('cle')
                    if (!selectedReplacement && availableCLEs.length > 0) {
                      setSelectedReplacement(availableCLEs[0].code)
                    }
                  }}
                  className={`w-full p-4 text-left transition-colors ${
                    selectedOption === 'cle' 
                      ? 'bg-purple-100' 
                      : 'bg-purple-50 hover:bg-purple-100'
                  }`}
                >
                  <div className="font-bold text-purple-800">
                    Contar {course.name} como CLE
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Contará como Curso de Libre Elección ({course.credits} créditos)
                  </div>
                </button>
                
                {selectedOption === 'cle' && availableCLEs.length > 0 && (
                  <div className="px-4 pb-4 bg-purple-50">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Reemplaza a:
                    </label>
                    <select
                      value={selectedReplacement}
                      onChange={(e) => setSelectedReplacement(e.target.value)}
                      className="w-full p-2 border border-purple-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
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
            className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedOption || ((selectedOption === 'cle' || selectedOption === 'electiva-prof' || selectedOption === 'cientifica') && !selectedReplacement)}
            className={`px-6 py-2 rounded-lg transition-colors ${
              selectedOption && (selectedOption === 'regular' || selectedReplacement)
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  )
}
