'use client'

import { useEffect } from 'react'

type ElectivasInfoModalProps = {
  onClose: () => void
  theme: 'light' | 'dark'
}

export default function ElectivasInfoModal({ onClose, theme }: ElectivasInfoModalProps) {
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
            Información sobre Electivas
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
