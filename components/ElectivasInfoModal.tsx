'use client'

import { useEffect } from 'react'
import type { CurriculumConfig } from '@/lib/types'
import { getElectivesInfoContent } from '@/lib/electivesInfoRegistry'

type ElectivasInfoModalProps = {
  onClose: () => void
  curriculumConfig?: CurriculumConfig
  theme: 'light' | 'dark'
}

import { useTheme } from "@/lib/themeContext";

export default function ElectivasInfoModal({ onClose, curriculumConfig }: Omit<ElectivasInfoModalProps, 'theme'>) {
  const { theme } = useTheme();
  const content = getElectivesInfoContent(curriculumConfig?.ruleset)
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-2 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div style={{
        backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      }} className="mx-2 sm:mx-4 max-h-[90svh] w-full max-w-3xl overflow-y-auto rounded-xl p-4 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-2">
          <h2 style={{
            color: theme === 'dark' ? '#f1f5f9' : '#1f2937',
          }} className="text-lg font-bold sm:text-2xl">
            {content.modalTitle}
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
        
        <div style={{ color: theme === 'dark' ? '#d1d5db' : '#374151' }} className="space-y-4 sm:space-y-6">
          {/* Electivas Profesionales */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(67, 56, 202, 0.1)' : '#eef2ff',
            borderColor: theme === 'dark' ? '#3730a3' : '#e0e7ff',
          }} className="rounded-lg border-2 p-3 sm:p-4">
            <h3 style={{
              color: theme === 'dark' ? '#a5b4fc' : '#312e81',
            }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
              <span>{content.professionalElectives.title}</span>
            </h3>
            <p style={{
              color: theme === 'dark' ? '#c7d2fe' : '#3730a3',
            }} className="text-sm mb-3">
              {content.professionalElectives.description}
            </p>
            <a
              href={content.professionalElectives.link.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                backgroundColor: theme === 'dark' ? '#4338ca' : '#4f46e5',
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
            >
              {content.professionalElectives.link.label}
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* Electivas Científicas e Ingeniería */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(109, 40, 217, 0.1)' : '#f3e8ff',
            borderColor: theme === 'dark' ? '#6d28d9' : '#e9d5ff',
          }} className="rounded-lg border-2 p-3 sm:p-4">
            <h3 style={{
              color: theme === 'dark' ? '#c4b5fd' : '#581c87',
            }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
              <span>{content.scientificElectives.title}</span>
            </h3>
            <p style={{
              color: theme === 'dark' ? '#ddd6fe' : '#7e22ce',
            }} className="text-sm mb-3">
              {content.scientificElectives.description}
            </p>
            <a
              href={content.scientificElectives.link.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                backgroundColor: theme === 'dark' ? '#7c3aed' : '#a855f7',
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
            >
              {content.scientificElectives.link.label}
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* CLE - Créditos de Libre Elección */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(34, 197, 94, 0.1)' : '#f0fdf4',
            borderColor: theme === 'dark' ? '#22c55e' : '#dcfce7',
          }} className="rounded-lg border-2 p-3 sm:p-4">
            <h3 style={{
              color: theme === 'dark' ? '#86efac' : '#15803d',
            }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
              <span>{content.cle.title}</span>
            </h3>
            <div style={{
              color: theme === 'dark' ? '#bbf7d0' : '#166534',
            }} className="text-sm space-y-3">
              <p className="font-semibold">
                {content.cle.intro}
              </p>
              <ul className="space-y-2 list-disc list-inside pl-2">
                {content.cle.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              <a
                href={content.cle.link.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: theme === 'dark' ? '#16a34a' : '#22c55e',
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
              >
                {content.cle.link.label}
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>

          {content.cbuCommunication && (
            <div style={{
              backgroundColor: theme === 'dark' ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
              borderColor: theme === 'dark' ? '#2563eb' : '#bfdbfe',
            }} className="rounded-lg border-2 p-3 sm:p-4">
              <h3 style={{
                color: theme === 'dark' ? '#93c5fd' : '#1d4ed8',
              }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
                <span>{content.cbuCommunication.title}</span>
              </h3>
              <div style={{
                color: theme === 'dark' ? '#bfdbfe' : '#1e3a8a',
              }} className="text-sm space-y-2">
                {content.cbuCommunication.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {content.cbuCommunication.link && (
                  <a
                    href={content.cbuCommunication.link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      backgroundColor: theme === 'dark' ? '#1d4ed8' : '#2563eb',
                    }}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
                  >
                    {content.cbuCommunication.link.label}
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                )}
                <p className="text-xs opacity-80">
                  {content.cbuCommunication.note}
                </p>
              </div>
            </div>
          )}

          {/* Extracreditación */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(2, 132, 199, 0.12)' : '#e0f2fe',
            borderColor: theme === 'dark' ? '#0ea5e9' : '#bae6fd',
          }} className="rounded-lg border-2 p-3 sm:p-4">
            <h3 style={{
              color: theme === 'dark' ? '#7dd3fc' : '#075985',
            }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
              <span>{content.extracreditation.title}</span>
            </h3>
            <div className="space-y-2 text-sm" style={{ color: theme === 'dark' ? '#d1f4ff' : '#0c4a6e' }}>
              <p className="font-semibold">{content.extracreditation.intro}</p>
              <p>
                {content.extracreditation.reformedRule}
              </p>
              <p>
                {content.extracreditation.oldRule}
              </p>
              <p className="text-xs opacity-80">
                {content.extracreditation.note}
              </p>
            </div>
          </div>

          {/* Intersemestrales */}
          <div style={{
            backgroundColor: theme === 'dark' ? 'rgba(6, 182, 212, 0.1)' : '#cffafe',
            borderColor: theme === 'dark' ? '#06b6d4' : '#a5f3fc',
          }} className="rounded-lg border-2 p-3 sm:p-4">
            <h3 style={{
              color: theme === 'dark' ? '#67e8f9' : '#155e75',
            }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
              <span>{content.intersemestral.title}</span>
            </h3>
            <div className="space-y-2 text-sm" style={{ color: theme === 'dark' ? '#a5f3fc' : '#0e7490' }}>
              <p>
                {content.intersemestral.description}
              </p>
              <p className="text-xs opacity-80">
                <span className="font-semibold">En el planificador:</span> {content.intersemestral.plannerNote.replace('En el planificador: ', '')}
                <span className="font-semibold" style={{
                  color: theme === 'dark' ? '#10b981' : '#059669'
                }}> esmeralda</span>
              </p>
              <a
                href={content.intersemestral.link.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: theme === 'dark' ? '#0891b2' : '#06b6d4',
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
              >
                {content.intersemestral.link.label}
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>

          {/* Prueba de Logro de Español (solo pensums anteriores a 2026-20) */}
          {content.pruebaLogroEspanol && (
            <div style={{
              backgroundColor: theme === 'dark' ? 'rgba(225, 29, 72, 0.1)' : '#ffe4e6',
              borderColor: theme === 'dark' ? '#e11d48' : '#fecdd3',
            }} className="rounded-lg border-2 p-3 sm:p-4">
              <h3 style={{
                color: theme === 'dark' ? '#fda4af' : '#9f1239',
              }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
                <span>{content.pruebaLogroEspanol.title}</span>
              </h3>
              <p style={{
                color: theme === 'dark' ? '#fecdd3' : '#be123c',
              }} className="text-sm mb-3">
                {content.pruebaLogroEspanol.description}
              </p>
              <a
                href={content.pruebaLogroEspanol.link.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: theme === 'dark' ? '#be123c' : '#e11d48',
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
              >
                {content.pruebaLogroEspanol.link.label}
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          )}

          {content.tipoEpsilon && (
              <div style={{
                backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.1)' : '#fef3c7',
                borderColor: theme === 'dark' ? '#d97706' : '#fcd34d',
              }} className="rounded-lg border-2 p-3 sm:p-4">
                <h3 style={{
                  color: theme === 'dark' ? '#fcd34d' : '#92400e',
                }} className="mb-2 flex items-center gap-2 text-base font-bold sm:text-lg">
                  <span>{content.tipoEpsilon.title}</span>
                </h3>
                <div style={{
                  color: theme === 'dark' ? '#fed7aa' : '#78350f',
                }} className="text-sm space-y-4">
                  <div className="space-y-1">
                    {content.tipoEpsilon.requirements.map((requirement) => (
                      <div
                        key={requirement}
                        className="font-semibold text-base"
                        style={{ color: theme === 'dark' ? '#fbbf24' : '#b45309' }}
                      >
                        {requirement}
                      </div>
                    ))}
                    <p className="text-xs opacity-80">
                      {content.tipoEpsilon.requirementNote}
                    </p>
                    {content.tipoEpsilon.importantNote && (
                      <div
                        style={{
                          backgroundColor: theme === 'dark' ? 'rgba(245, 158, 11, 0.16)' : '#ffedd5',
                          borderColor: theme === 'dark' ? '#f59e0b' : '#fb923c',
                          color: theme === 'dark' ? '#fde68a' : '#9a3412',
                        }}
                        className="mt-2 rounded-md border px-3 py-2"
                      >
                        <p className="text-xs font-bold uppercase tracking-wide">Importante</p>
                        <p className="mt-1 text-sm font-medium">
                          {content.tipoEpsilon.importantNote}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div className="border-t pt-3" style={{
                    borderColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.3)' : 'rgba(217, 119, 6, 0.3)',
                  }}>
                    <h4 className="font-semibold mb-1">¿Qué son los cursos tipo E?</h4>
                    <p className="mb-2">
                      {content.tipoEpsilon.tipoEDescription}
                    </p>
                    <p className="text-xs bg-opacity-50 p-2 rounded italic" style={{
                      backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.2)' : 'rgba(217, 119, 6, 0.2)',
                    }}>
                      <strong>Ejemplo:</strong> {content.tipoEpsilon.tipoEExample}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-1">¿Qué son los cursos tipo Épsilon?</h4>
                    <p className="mb-2">
                      {content.tipoEpsilon.tipoEpsilonDescription}
                    </p>
                    <p className="text-xs bg-opacity-50 p-2 rounded italic" style={{
                      backgroundColor: theme === 'dark' ? 'rgba(217, 119, 6, 0.2)' : 'rgba(217, 119, 6, 0.2)',
                    }}>
                      <strong>Ejemplo:</strong> {content.tipoEpsilon.tipoEpsilonExample}
                    </p>
                  </div>

                  <a
                    href={content.tipoEpsilon.link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      backgroundColor: theme === 'dark' ? '#d97706' : '#f59e0b',
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
                  >
                    {content.tipoEpsilon.link.label}
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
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
            className="w-full rounded-lg px-6 py-2 font-semibold transition-colors hover:opacity-90 sm:w-auto"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
