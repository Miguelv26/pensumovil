'use client'

import { Course } from '@/lib/types'
import { useState } from 'react'

type OptionalCourseModalProps = {
  course: Course
  otherCourse: Course | null
  availableCLEs: Course[]
  availableElectivas: Course[]
  availableCientificas: Course[]
  completedCourses: Set<string>
  onChoice: (courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => void
  onClose: () => void
  theme: 'light' | 'dark'
}

import { useTheme } from "@/lib/themeContext";

export default function OptionalCourseModal({ course, otherCourse, availableCLEs, availableElectivas, availableCientificas, completedCourses, onChoice, onClose }: Omit<OptionalCourseModalProps, 'theme'>) {
  const { theme } = useTheme();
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
      // Para cursos adicionales, homologan el curso seleccionado
      onChoice(course.code, 'cle', selectedReplacement)
    }
    
    onClose()
  }

  const isAdditionalCourse = course.optionalGroup === 'additional-courses'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-2 sm:p-4" onClick={onClose}>
      <div style={{
        backgroundColor: 'var(--m-superficie)',
      }} role="dialog" aria-modal="true" className="m-modal m-modal-viejo mx-2 sm:mx-4 max-h-[90svh] w-full max-w-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 style={{
          color: 'var(--m-tinta)',
        }} className="mb-4 text-xl font-bold sm:text-2xl">
          ¿Cómo cuenta este curso?
        </h2>
        
        <div style={{
          color: 'var(--m-tinta)',
        }} className="mb-6">
          <p className="mb-3 font-semibold">Has seleccionado:</p>
          <div style={{
            backgroundColor: 'var(--m-fondo)',
            borderColor: 'var(--m-tinta)',
          }} className="mb-6 rounded-lg border p-3 sm:p-4">
            <div style={{
              color: 'var(--m-tinta)',
            }} className="font-bold text-sm">{course.name}</div>
            <div style={{
              color: 'var(--m-tinta)',
            }} className="text-sm font-semibold">{course.code}, {course.credits} créditos</div>
            {otherCourse && (
              <>
                <div style={{
                  color: 'var(--m-suave)',
                }} className="text-xs mt-2">y</div>
                <div style={{
                  color: 'var(--m-tinta)',
                }} className="font-bold text-sm mt-1">{otherCourse.name}</div>
                <div style={{
                  color: 'var(--m-tinta)',
                }} className="text-sm font-semibold">{otherCourse.code}, {otherCourse.credits} créditos</div>
              </>
            )}
          </div>

          <p style={{
            color: 'var(--m-tinta)',
          }} className="mb-4 font-semibold">
            {isAdditionalCourse 
              ? 'Elige cómo homologar este curso:'
              : 'Elige cómo deseas contar este curso:'}
          </p>
        </div>

        <div className="space-y-3 mb-6">
          {isAdditionalCourse ? (
            <>
              {/* Electiva Científica option */}
              <div>
                <label
                  className="flex items-start p-4 border-2 rounded-lg transition-all cursor-pointer"
                  style={{
                    borderColor: selectedOption === 'cientifica'
                      ? (theme === 'dark' ? '#f59e0b' : '#fb923c')
                      : (theme === 'dark' ? '#6b7280' : '#e5e7eb'),
                    backgroundColor: selectedOption === 'cientifica'
                      ? (theme === 'dark' ? 'rgba(217, 119, 6, 0.1)' : '#fef3c7')
                      : (theme === 'dark' ? 'rgba(107, 114, 128, 0.05)' : '#fafafa'),
                  }}
                >
                  <input
                    type="radio"
                    name="option"
                    value="cientifica"
                    checked={selectedOption === 'cientifica'}
                    onChange={() => {
                      setSelectedOption('cientifica')
                      if (!selectedReplacement && availableCientificas.length > 0) {
                        setSelectedReplacement(availableCientificas[0].code)
                      }
                    }}
                    className="mt-1 w-4 h-4 cursor-pointer"
                  />
                  <div className="ml-3 flex-1">
                    <div style={{
                      color: theme === 'dark' ? '#fcd34d' : '#92400e',
                    }} className="font-bold">Electiva Científica</div>
                    <div style={{
                      color: 'var(--m-suave)',
                    }} className="text-sm mt-1">
                      Contará como Electiva Científica ({course.credits} créditos)
                    </div>
                  </div>
                </label>

                {selectedOption === 'cientifica' && availableCientificas.length > 0 && (
                  <div style={{
                    backgroundColor: 'var(--m-fondo)',
                    borderColor: theme === 'dark' ? 'rgba(245, 158, 11, 0.3)' : '#fef3c7',
                  }} className="mt-2 rounded-lg border p-3 sm:ml-8 sm:p-4">
                    <label style={{
                      color: 'var(--m-tinta)',
                    }} className="block text-sm font-semibold mb-3">
                      ¿Cuál Electiva Científica reemplaza?
                    </label>
                    <div className="space-y-2">
                      {availableCientificas.map((cien) => {
                        const isCompleted = completedCourses.has(cien.code)
                        return (
                        <label key={cien.code} className={`flex items-center p-2 border rounded transition-all ${isCompleted ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                          style={{
                            borderColor: selectedReplacement === cien.code
                              ? (theme === 'dark' ? '#f59e0b' : '#fb923c')
                              : (theme === 'dark' ? '#4b5563' : '#d1d5db'),
                            backgroundColor: selectedReplacement === cien.code
                              ? (theme === 'dark' ? 'rgba(217, 119, 6, 0.15)' : '#fed7aa')
                              : (theme === 'dark' ? 'rgba(217, 119, 6, 0.05)' : '#fef3c7'),
                          }}
                        >
                          <input
                            type="radio"
                            name="cientifica-replacement"
                            value={cien.code}
                            checked={selectedReplacement === cien.code}
                            onChange={() => !isCompleted && setSelectedReplacement(cien.code)}
                            disabled={isCompleted}
                            className={`w-4 h-4 ${isCompleted ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                          />
                          <div className="ml-2 flex-1">
                            <div style={{
                              color: selectedReplacement === cien.code
                                ? (theme === 'dark' ? '#fcd34d' : '#92400e')
                                : (theme === 'dark' ? '#cbd5e1' : '#6b7280'),
                            }} className="text-sm font-semibold">
                              {cien.code}, {cien.credits} créditos
                              {isCompleted && (
                                <span style={{ color: theme === 'dark' ? '#ef4444' : '#dc2626' }} className="ml-2 text-xs"> Ya completado</span>
                              )}
                            </div>
                            <div style={{
                              color: 'var(--m-suave)',
                            }} className="text-xs">
                              {cien.name}
                            </div>
                          </div>
                        </label>
                      )})
                      }
                    </div>
                  </div>
                )}
              </div>

              {/* CLE option */}
              <div>
                <label
                  className="flex items-start p-4 border-2 rounded-lg transition-all cursor-pointer"
                  style={{
                    borderColor: selectedOption === 'cle'
                      ? (theme === 'dark' ? '#a78bfa' : '#d8b4fe')
                      : (theme === 'dark' ? '#6b7280' : '#e5e7eb'),
                    backgroundColor: selectedOption === 'cle'
                      ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.1)' : '#f3e8ff')
                      : (theme === 'dark' ? 'rgba(107, 114, 128, 0.05)' : '#fafafa'),
                  }}
                >
                  <input
                    type="radio"
                    name="option"
                    value="cle"
                    checked={selectedOption === 'cle'}
                    onChange={() => {
                      setSelectedOption('cle')
                      if (!selectedReplacement && availableCLEs.length > 0) {
                        setSelectedReplacement(availableCLEs[0].code)
                      }
                    }}
                    className="mt-1 w-4 h-4 cursor-pointer"
                  />
                  <div className="ml-3 flex-1">
                    <div style={{
                      color: theme === 'dark' ? '#d8b4fe' : '#7e22ce',
                    }} className="font-bold">Curso de Libre Elección</div>
                    <div style={{
                      color: 'var(--m-suave)',
                    }} className="text-sm mt-1">
                      Contará como CLE ({course.credits} créditos)
                    </div>
                  </div>
                </label>

                {selectedOption === 'cle' && availableCLEs.length > 0 && (
                  <div style={{
                    backgroundColor: 'var(--m-fondo)',
                    borderColor: theme === 'dark' ? 'rgba(167, 139, 250, 0.3)' : '#f3e8ff',
                  }} className="mt-2 rounded-lg border p-3 sm:ml-8 sm:p-4">
                    <label style={{
                      color: 'var(--m-tinta)',
                    }} className="block text-sm font-semibold mb-3">
                      ¿Cuál CLE reemplaza?
                    </label>
                    <div className="space-y-2">
                      {availableCLEs.map((cle) => {
                        const isCompleted = completedCourses.has(cle.code)
                        return (
                        <label key={cle.code} className={`flex items-center p-2 border rounded transition-all ${isCompleted ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                          style={{
                            borderColor: selectedReplacement === cle.code
                              ? (theme === 'dark' ? '#a78bfa' : '#d8b4fe')
                              : (theme === 'dark' ? '#4b5563' : '#d1d5db'),
                            backgroundColor: selectedReplacement === cle.code
                              ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.15)' : '#ede9fe')
                              : (theme === 'dark' ? 'rgba(124, 58, 237, 0.05)' : '#faf5ff'),
                          }}
                        >
                          <input
                            type="radio"
                            name="cle-replacement"
                            value={cle.code}
                            checked={selectedReplacement === cle.code}
                            onChange={() => !isCompleted && setSelectedReplacement(cle.code)}
                            disabled={isCompleted}
                            className={`w-4 h-4 ${isCompleted ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                          />
                          <div className="ml-2 flex-1">
                            <div style={{
                              color: selectedReplacement === cle.code
                                ? (theme === 'dark' ? '#d8b4fe' : '#7e22ce')
                                : (theme === 'dark' ? '#cbd5e1' : '#6b7280'),
                            }} className="text-sm font-semibold">
                              {cle.code}, {cle.credits} créditos
                              {isCompleted && (
                                <span style={{ color: theme === 'dark' ? '#ef4444' : '#dc2626' }} className="ml-2 text-xs"> Ya completado</span>
                              )}
                            </div>
                            <div style={{
                              color: 'var(--m-suave)',
                            }} className="text-xs">
                              {cle.name}
                            </div>
                          </div>
                        </label>
                      )})}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Electiva Profesional option */}
              <div>
                <label
                  className="flex items-start p-4 border-2 rounded-lg transition-all cursor-pointer"
                  style={{
                    borderColor: selectedOption === 'electiva-prof'
                      ? (theme === 'dark' ? '#22c55e' : '#86efac')
                      : (theme === 'dark' ? '#6b7280' : '#e5e7eb'),
                    backgroundColor: selectedOption === 'electiva-prof'
                      ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.1)' : '#f0fdf4')
                      : (theme === 'dark' ? 'rgba(107, 114, 128, 0.05)' : '#fafafa'),
                  }}
                >
                  <input
                    type="radio"
                    name="option"
                    value="electiva-prof"
                    checked={selectedOption === 'electiva-prof'}
                    onChange={() => {
                      setSelectedOption('electiva-prof')
                      if (!selectedReplacement && availableElectivas.length > 0) {
                        setSelectedReplacement(availableElectivas[0].code)
                      }
                    }}
                    className="mt-1 w-4 h-4 cursor-pointer"
                  />
                  <div className="ml-3 flex-1">
                    <div style={{
                      color: theme === 'dark' ? '#86efac' : '#166534',
                    }} className="font-bold">Electiva Profesional</div>
                    <div style={{
                      color: 'var(--m-suave)',
                    }} className="text-sm mt-1">
                      Solo 2 de {course.credits} créditos contarán (faltarán {Math.max(0, course.credits - 2)} créditos)
                    </div>
                  </div>
                </label>

                {selectedOption === 'electiva-prof' && availableElectivas.length > 0 && (
                  <div style={{
                    backgroundColor: 'var(--m-fondo)',
                    borderColor: theme === 'dark' ? 'rgba(34, 197, 94, 0.3)' : '#dcfce7',
                  }} className="mt-2 rounded-lg border p-3 sm:ml-8 sm:p-4">
                    <label style={{
                      color: 'var(--m-tinta)',
                    }} className="block text-sm font-semibold mb-3">
                      ¿Cuál Electiva Profesional reemplaza?
                    </label>
                    <div className="space-y-2">
                      {availableElectivas.map((elec) => {
                        const isCompleted = completedCourses.has(elec.code)
                        return (
                        <label key={elec.code} className={`flex items-center p-2 border rounded transition-all ${isCompleted ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                          style={{
                            borderColor: selectedReplacement === elec.code
                              ? (theme === 'dark' ? '#22c55e' : '#86efac')
                              : (theme === 'dark' ? '#4b5563' : '#d1d5db'),
                            backgroundColor: selectedReplacement === elec.code
                              ? (theme === 'dark' ? 'rgba(34, 197, 94, 0.15)' : '#dcfce7')
                              : (theme === 'dark' ? 'rgba(34, 197, 94, 0.05)' : '#f0fdf4'),
                          }}
                        >
                          <input
                            type="radio"
                            name="electiva-replacement"
                            value={elec.code}
                            checked={selectedReplacement === elec.code}
                            onChange={() => !isCompleted && setSelectedReplacement(elec.code)}
                            disabled={isCompleted}
                            className={`w-4 h-4 ${isCompleted ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                          />
                          <div className="ml-2 flex-1">
                            <div style={{
                              color: selectedReplacement === elec.code
                                ? (theme === 'dark' ? '#86efac' : '#166534')
                                : (theme === 'dark' ? '#cbd5e1' : '#6b7280'),
                            }} className="text-sm font-semibold">
                              {elec.code}, {elec.credits} créditos
                              {isCompleted && (
                                <span style={{ color: theme === 'dark' ? '#ef4444' : '#dc2626' }} className="ml-2 text-xs"> Ya completado</span>
                              )}
                            </div>
                            <div style={{
                              color: 'var(--m-suave)',
                            }} className="text-xs">
                              {elec.name}
                            </div>
                          </div>
                        </label>
                      )})
                      }
                    </div>
                  </div>
                )}
              </div>

              {/* CLE option */}
              <div>
                <label
                  className="flex items-start p-4 border-2 rounded-lg transition-all cursor-pointer"
                  style={{
                    borderColor: selectedOption === 'cle'
                      ? (theme === 'dark' ? '#a78bfa' : '#d8b4fe')
                      : (theme === 'dark' ? '#6b7280' : '#e5e7eb'),
                    backgroundColor: selectedOption === 'cle'
                      ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.1)' : '#f3e8ff')
                      : (theme === 'dark' ? 'rgba(107, 114, 128, 0.05)' : '#fafafa'),
                  }}
                >
                  <input
                    type="radio"
                    name="option"
                    value="cle"
                    checked={selectedOption === 'cle'}
                    onChange={() => {
                      setSelectedOption('cle')
                      if (!selectedReplacement && availableCLEs.length > 0) {
                        setSelectedReplacement(availableCLEs[0].code)
                      }
                    }}
                    className="mt-1 w-4 h-4 cursor-pointer"
                  />
                  <div className="ml-3 flex-1">
                    <div style={{
                      color: theme === 'dark' ? '#d8b4fe' : '#7e22ce',
                    }} className="font-bold">Curso de Libre Elección</div>
                    <div style={{
                      color: 'var(--m-suave)',
                    }} className="text-sm mt-1">
                      Contará como CLE ({course.credits} créditos)
                    </div>
                  </div>
                </label>

                {selectedOption === 'cle' && availableCLEs.length > 0 && (
                  <div style={{
                    backgroundColor: 'var(--m-fondo)',
                    borderColor: theme === 'dark' ? 'rgba(167, 139, 250, 0.3)' : '#f3e8ff',
                  }} className="mt-2 rounded-lg border p-3 sm:ml-8 sm:p-4">
                    <label style={{
                      color: 'var(--m-tinta)',
                    }} className="block text-sm font-semibold mb-3">
                      ¿Cuál CLE reemplaza?
                    </label>
                    <div className="space-y-2">
                      {availableCLEs.map((cle) => {
                        const isCompleted = completedCourses.has(cle.code)
                        return (
                        <label key={cle.code} className={`flex items-center p-2 border rounded transition-all ${isCompleted ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                          style={{
                            borderColor: selectedReplacement === cle.code
                              ? (theme === 'dark' ? '#a78bfa' : '#d8b4fe')
                              : (theme === 'dark' ? '#4b5563' : '#d1d5db'),
                            backgroundColor: selectedReplacement === cle.code
                              ? (theme === 'dark' ? 'rgba(124, 58, 237, 0.15)' : '#ede9fe')
                              : (theme === 'dark' ? 'rgba(124, 58, 237, 0.05)' : '#faf5ff'),
                          }}
                        >
                          <input
                            type="radio"
                            name="cle-replacement"
                            value={cle.code}
                            checked={selectedReplacement === cle.code}
                            onChange={() => !isCompleted && setSelectedReplacement(cle.code)}
                            disabled={isCompleted}
                            className={`w-4 h-4 ${isCompleted ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                          />
                          <div className="ml-2 flex-1">
                            <div style={{
                              color: selectedReplacement === cle.code
                                ? (theme === 'dark' ? '#d8b4fe' : '#7e22ce')
                                : (theme === 'dark' ? '#cbd5e1' : '#6b7280'),
                            }} className="text-sm font-semibold">
                              {cle.code}, {cle.credits} créditos
                              {isCompleted && (
                                <span style={{ color: theme === 'dark' ? '#ef4444' : '#dc2626' }} className="ml-2 text-xs"> Ya completado</span>
                              )}
                            </div>
                            <div style={{
                              color: 'var(--m-suave)',
                            }} className="text-xs">
                              {cle.name}
                            </div>
                          </div>
                        </label>
                      )})
                      }
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row sm:gap-3">
          <button
            onClick={onClose}
            style={{
              backgroundColor: 'var(--m-fondo)',
              color: 'var(--m-tinta)',
            }}
            className="w-full rounded-lg px-6 py-2 transition-opacity hover:opacity-90 sm:w-auto"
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
            className="w-full rounded-lg px-6 py-2 transition-opacity disabled:cursor-not-allowed hover:opacity-90 sm:w-auto"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  )
}
