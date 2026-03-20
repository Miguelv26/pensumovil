'use client'

import { useEffect } from 'react'
import type { CurriculumConfig } from '@/lib/types'

type ElectivasInfoModalProps = {
  onClose: () => void
  curriculumConfig?: CurriculumConfig
  theme: 'light' | 'dark'
}

import { useTheme } from "@/lib/themeContext";

export default function ElectivasInfoModal({ onClose, curriculumConfig }: Omit<ElectivasInfoModalProps, 'theme'>) {
  const { theme } = useTheme();
  const is2026Ruleset = curriculumConfig?.ruleset === 'isis-2026-2'
  const is2025Ruleset = curriculumConfig?.ruleset === 'isis-2025'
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
    <div className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      }} className="rounded-xl shadow-2xl p-6 max-w-3xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 style={{
            color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
          }} className="text-2xl font-bold">
            Información sobre el pensum y electivas
          </h2>
          <button
            onClick={onClose}
            style={{
              borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
              backgroundColor: theme === 'dark' ? '#1e293b' : '#f3f4f6',
              color: theme === 'dark' ? '#9ca3af' : '#4b5563',
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full border transition hover:opacity-80"
            title="Cerrar"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div style={{ color: theme === 'dark' ? '#d1d5db' : '#374151' }} className="space-y-6">
          {/* Electivas Profesionales */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(67, 56, 202, 0.1)' : '#eef2ff',
            borderColor: theme === 'dark' ? '#3730a3' : '#e0e7ff',
          }} className="p-4 rounded-lg border-2">
            <h3 style={{
              color: theme === 'dark' ? '#a5b4fc' : '#312e81',
            }} className="text-lg font-bold mb-2 flex items-center gap-2">
              <span>Electivas Profesionales</span>
            </h3>
            <p style={{
              color: theme === 'dark' ? '#c7d2fe' : '#3730a3',
            }} className="text-sm mb-3">
              Cursos de maestría que profundizan en áreas específicas de Ingeniería de Sistemas y Computación.
            </p>
            <a
              href="https://sistemas.uniandes.edu.co/es/isis-activos/electivas/profesionales"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                backgroundColor: theme === 'dark' ? '#4338ca' : '#4f46e5',
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-white rounded-lg transition hover:opacity-90 text-sm font-semibold"
            >
              Ver electivas profesionales
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* Electivas Científicas e Ingeniería */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(109, 40, 217, 0.1)' : '#f3e8ff',
            borderColor: theme === 'dark' ? '#6d28d9' : '#e9d5ff',
          }} className="p-4 rounded-lg border-2">
            <h3 style={{
              color: theme === 'dark' ? '#c4b5fd' : '#581c87',
            }} className="text-lg font-bold mb-2 flex items-center gap-2">
              <span>Electivas Científicas e Ingeniería</span>
            </h3>
            <p style={{
              color: theme === 'dark' ? '#ddd6fe' : '#7e22ce',
            }} className="text-sm mb-3">
              Cursos de ciencias básicas e ingeniería que complementan tu formación técnica.
            </p>
            <a
              href="https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                backgroundColor: theme === 'dark' ? '#7c3aed' : '#a855f7',
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-white rounded-lg transition hover:opacity-90 text-sm font-semibold"
            >
              Ver electivas científicas
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* CLE - Créditos de Libre Elección */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(34, 197, 94, 0.1)' : '#f0fdf4',
            borderColor: theme === 'dark' ? '#22c55e' : '#dcfce7',
          }} className="p-4 rounded-lg border-2">
            <h3 style={{
              color: theme === 'dark' ? '#86efac' : '#15803d',
            }} className="text-lg font-bold mb-2 flex items-center gap-2">
              <span>CLE - Créditos de Libre Elección</span>
            </h3>
            <div style={{
              color: theme === 'dark' ? '#bbf7d0' : '#166534',
            }} className="text-sm space-y-3">
              <p className="font-semibold">
                Mínimo 6 créditos libres que puedes escoger de cualquier unidad académica según tus intereses.
              </p>
              <ul className="space-y-2 list-disc list-inside pl-2">
                <li>Cualquier curso de la Universidad (si cumples prerrequisitos)</li>
                <li>Cursos de inglés cuentan como CLE</li>
                <li>3 deportes = 1 CLE</li>
                <li>Pueden usarse para opciones, dobles programas o áreas extracurriculares</li>
              </ul>
              <a
                href="https://uniandes.smartcatalogiq.com/es-es/2025/catalogo/educacion-general/creditos-de-libre-eleccion/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: theme === 'dark' ? '#16a34a' : '#22c55e',
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-white rounded-lg transition hover:opacity-90 text-sm font-semibold mt-2"
              >
                Más información sobre CLE
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>

          {/* CBU y comunicación (reglas por pensum reformado) */}
          {(is2025Ruleset || is2026Ruleset) && (
            <div style={{
              backgroundColor: theme === 'dark' ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
              borderColor: theme === 'dark' ? '#2563eb' : '#bfdbfe',
            }} className="p-4 rounded-lg border-2">
              <h3 style={{
                color: theme === 'dark' ? '#93c5fd' : '#1d4ed8',
              }} className="text-lg font-bold mb-2 flex items-center gap-2">
                <span>CBU y requisito de comunicación</span>
              </h3>
              <div style={{
                color: theme === 'dark' ? '#bfdbfe' : '#1e3a8a',
              }} className="text-sm space-y-2">
                {is2026Ruleset ? (
                  <>
                    <p>
                      <span className="font-semibold">Regla 2026-2 (CBU):</span> mínimo <span className="font-semibold">5 cursos</span>,
                      <span className="font-semibold"> 12 créditos</span> y <span className="font-semibold">2 áreas</span>.
                    </p>
                    <p>
                      Para este plan, <span className="font-semibold">Pensamiento Científico</span> y
                      <span className="font-semibold"> Ciencia, Tecnología y Sociedad</span> se consideran áreas equivalentes para el conteo por áreas.
                    </p>
                    <p>
                      <span className="font-semibold">Comunicación en 2026-2:</span> se modela con el curso
                      <span className="font-semibold"> PCC-XXXX (Pensar, Comunicar y Colaborar)</span> en prerrequisitos/correquisitos del mapa.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      <span className="font-semibold">Comunicación en 2025-2:</span> se refleja en la ruta de
                      <span className="font-semibold"> Escritura Universitaria I y II (ESCR-1101/ESCR-1102)</span> dentro del mapa.
                    </p>
                  </>
                )}
                <p className="text-xs opacity-80">
                  Nota de transparencia: este modal explica reglas del pensum activo; las validaciones oficiales siempre dependen de la normativa y revisión académica institucional.
                </p>
              </div>
            </div>
          )}

          {/* Extracreditación */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(2, 132, 199, 0.12)' : '#e0f2fe',
            borderColor: theme === 'dark' ? '#0ea5e9' : '#bae6fd',
          }} className="p-4 rounded-lg border-2">
            <h3 style={{
              color: theme === 'dark' ? '#7dd3fc' : '#075985',
            }} className="text-lg font-bold mb-2 flex items-center gap-2">
              <span>Extracreditación</span>
            </h3>
            <div className="space-y-2 text-sm" style={{ color: theme === 'dark' ? '#d1f4ff' : '#0c4a6e' }}>
              <p className="font-semibold">¿Por qué cambia el límite de créditos entre pensum?</p>
              <p>
                <span className="font-semibold">Programas reformados (Pensum 2025-2 y 2026-2)</span>: El tope depende del semestre matriculado.
                Referencia usada por el planificador: <span className="font-semibold">16 (1°), 18 (2°), 18 (3°+)</span> y
                <span className="font-semibold"> hasta 21</span> solo con aprobación de extracreditación.
              </p>
              <p>
                <span className="font-semibold">Programas no reformados (antes de 2025-2)</span>: Estos topes normativos
                de 16/18/21 <span className="font-semibold">no aplican</span>; para Ingeniería de Sistemas antiguo se usa
                un tope de <span className="font-semibold">20 créditos</span> por defecto, y
                <span className="font-semibold"> hasta 25</span> solo con condición de promedio habilitada.
              </p>
              <p className="text-xs opacity-80">
                Nota: Este planificador no calcula promedio real ni validaciones académicas oficiales. Cuando el promedio
                no está disponible, la opción de 21 se maneja como aprobación manual explícita.
              </p>
            </div>
          </div>

          {/* Intersemestrales */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(6, 182, 212, 0.1)' : '#cffafe',
            borderColor: theme === 'dark' ? '#06b6d4' : '#a5f3fc',
          }} className="p-4 rounded-lg border-2">
            <h3 style={{
              color: theme === 'dark' ? '#67e8f9' : '#155e75',
            }} className="text-lg font-bold mb-2 flex items-center gap-2">
              <span>Intersemestrales</span>
            </h3>
            <div className="space-y-2 text-sm" style={{ color: theme === 'dark' ? '#a5f3fc' : '#0e7490' }}>
              <p>
                Los cursos intersemestrales son espacios académicos ofrecidos durante los periodos intermedios entre semestres regulares.
                Están diseñados para estudiantes que deseen <span className="font-semibold">adelantar o nivelar materias</span>,
                optimizando el tiempo disponible y facilitando la continuidad de su proceso formativo.
              </p>
              <p className="text-xs opacity-80">
                <span className="font-semibold">En el planificador:</span> Puedes marcar cualquier semestre como "Intersemestral"
                haciendo clic en su título. Esto cambiará su color a <span className="font-semibold" style={{
                  color: theme === 'dark' ? '#10b981' : '#059669'
                }}>esmeralda</span> y ajustará la numeración automáticamente.
              </p>
              <a
                href="https://sistemas.uniandes.edu.co/es/isis-activos/oferta-cursos"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: theme === 'dark' ? '#0891b2' : '#06b6d4',
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-white rounded-lg transition hover:opacity-90 text-sm font-semibold mt-2"
              >
                Más información sobre intersemestrales
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>

          {/* CURSOS TIPO E Y EPSILON */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.1)' : '#fef3c7',
            borderColor: theme === 'dark' ? '#d97706' : '#fcd34d',
          }} className="p-4 rounded-lg border-2">
            <h3 style={{
              color: theme === 'dark' ? '#fcd34d' : '#92400e',
            }} className="text-lg font-bold mb-2 flex items-center gap-2">
              <span>Cursos Tipo E y Cursos Tipo Épsilon</span>
            </h3>
            <div style={{
              color: theme === 'dark' ? '#fed7aa' : '#78350f',
            }} className="text-sm space-y-4">
              <div className="space-y-1">
                <div className="font-semibold text-base" style={{
                  color: theme === 'dark' ? '#fbbf24' : '#b45309',
                }}>
                  Obligatorio: Mínimo 2 cursos tipo E
                </div>
                <div className="font-semibold text-base" style={{
                  color: theme === 'dark' ? '#fbbf24' : '#b45309',
                }}>
                  Obligatorio: Mínimo 2 créditos en curso(s) tipo Épsilon
                </div>
                <p className="text-xs opacity-80">
                  Referencia informativa: este módulo no calcula automáticamente el cumplimiento de Tipo E/Épsilon.
                </p>
              </div>
              
              <div className="border-t pt-3" style={{
                borderColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.3)' : 'rgba(217, 119, 6, 0.3)',
              }}>
                <h4 className="font-semibold mb-1">¿Qué son los cursos tipo E?</h4>
                <p className="mb-2">
                  Cursos que incorporan la producción de textos en los objetivos pedagógicos. Los textos forman parte explícita de la metodología y son el centro del proceso de evaluación. Su objetivo es que mejores tus competencias analítica, reflexiva, argumentativa y de pensamiento crítico.
                </p>
                <p className="text-xs bg-opacity-50 p-2 rounded italic" style={{
                  backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.2)' : 'rgba(217, 119, 6, 0.2)',
                }}>
                  <strong>Ejemplo:</strong> "TI en las Organizaciones" cuenta como Tipo E para estudiantes del pensum antiguo que lograron verla.
                </p>
              </div>

              <div>
                <h4 className="font-semibold mb-1">¿Qué son los cursos tipo Épsilon?</h4>
                <p className="mb-2">
                  Cursos de cualquier disciplina que incluyen al menos un objetivo de formación ética de manera explícita en el programa. Estos cursos presentan actividades de enseñanza y aprendizaje orientadas al desarrollo del objetivo de formación ética, que será evaluada en el logro de dicho objetivo.
                </p>
                <p className="text-xs bg-opacity-50 p-2 rounded italic" style={{
                  backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.2)' : 'rgba(217, 119, 6, 0.2)',
                }}>
                  <strong>Ejemplo:</strong> "Introducción a la Programación" cuenta como Tipo Épsilon para ambos pensum.
                </p>
              </div>

              <a
                href="https://ofertadecursos.uniandes.edu.co"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: theme === 'dark' ? '#d97706' : '#f59e0b',
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-white rounded-lg transition hover:opacity-90 text-sm font-semibold"
              >
                Revisa la oferta de cursos
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            style={{
              backgroundColor: theme === 'dark' ? '#1e293b' : '#e5e7eb',
              color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
            }}
            className="px-6 py-2 rounded-lg transition-colors font-semibold hover:opacity-90"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
