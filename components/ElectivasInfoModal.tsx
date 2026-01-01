'use client'

import { useEffect } from 'react'

type ElectivasInfoModalProps = {
  onClose: () => void
}

export default function ElectivasInfoModal({ onClose }: ElectivasInfoModalProps) {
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
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-3xl mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800">
            Información sobre Electivas
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
            title="Cerrar"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="space-y-6 text-gray-700">
          {/* Electivas Profesionales */}
          <div className="p-4 bg-indigo-50 border-2 border-indigo-200 rounded-lg">
            <h3 className="text-lg font-bold text-indigo-900 mb-2 flex items-center gap-2">
              <span>Electivas Profesionales</span>
            </h3>
            <p className="text-sm text-indigo-800 mb-3">
              Cursos de maestría que profundizan en áreas específicas de Ingeniería de Sistemas y Computación.
            </p>
            <a
              href="https://sistemas.uniandes.edu.co/es/isis-activos/electivas/profesionales"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-semibold"
            >
              Ver electivas profesionales
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* Electivas Científicas e Ingeniería */}
          <div className="p-4 bg-purple-50 border-2 border-purple-200 rounded-lg">
            <h3 className="text-lg font-bold text-purple-900 mb-2 flex items-center gap-2">
              <span>Electivas Científicas e Ingeniería</span>
            </h3>
            <p className="text-sm text-purple-800 mb-3">
              Cursos de ciencias básicas e ingeniería que complementan tu formación técnica.
            </p>
            <a
              href="https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition text-sm font-semibold"
            >
              Ver electivas científicas
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* CLE - Créditos de Libre Elección */}
          <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
            <h3 className="text-lg font-bold text-green-900 mb-2 flex items-center gap-2">
              <span>CLE - Créditos de Libre Elección</span>
            </h3>
            <div className="text-sm text-green-800 space-y-3">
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
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-semibold mt-2"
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
            className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors font-semibold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
