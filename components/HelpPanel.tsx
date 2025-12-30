'use client'

import { useState } from 'react'

export default function HelpPanel() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Help Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110 z-40 font-bold text-xl"
        title="Ayuda"
      >
        ?
      </button>

      {/* Help Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 bg-white rounded-lg shadow-2xl w-96 max-h-96 overflow-y-auto z-40 p-6 border-l-4 border-blue-600">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">¿Cómo usar PensuMovil?</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 hover:text-gray-700 font-bold"
            >
              ✕
            </button>
          </div>

          <div className="space-y-4 text-sm text-gray-700">
            {/* Step 1 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">1️⃣ Selecciona tu pensum</h4>
              <p className="text-gray-600">Elige entre "Pensum Antiguo" o "Pensum 2025". Se mostrarán todos los cursos ordenados por semestres.</p>
            </div>

            {/* Step 2 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">2️⃣ Identifica cursos disponibles</h4>
              <p className="text-gray-600">Los cursos en <span className="font-semibold text-blue-600">azul</span> están disponibles. Los en <span className="font-semibold">gris</span> están bloqueados.</p>
            </div>

            {/* Step 3 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">3️⃣ Haz clic para completar</h4>
              <p className="text-gray-600">Haz clic en un curso azul para marcarlo como completado. Se pondrá verde y desbloqueará sus dependientes.</p>
            </div>

            {/* Step 4 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">4️⃣ Monitorea tu progreso</h4>
              <p className="text-gray-600">El panel izquierdo muestra tus créditos completados, disponibles y bloqueados. Tu progreso se guarda automáticamente.</p>
            </div>

            {/* Colors */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-semibold text-gray-900 mb-2">Significado de colores:</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-400 border border-green-600 rounded"></div>
                  <span>Completado</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-blue-200 border border-blue-500 rounded"></div>
                  <span>Disponible (prerreqs listos)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-gray-300 border border-gray-400 rounded"></div>
                  <span>Bloqueado (faltan prerreqs)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-yellow-200 border border-yellow-500 rounded"></div>
                  <span>Electiva completada (Electiva Prof.)</span>
                </div>
              </div>
            </div>

            {/* Extra tip */}
            <div className="bg-blue-50 p-3 rounded border-l-2 border-blue-500">
              <p className="text-xs text-blue-900">
                💡 <strong>Tip:</strong> Usa "Cambiar Pensum" para volver al inicio o "Limpiar todos" para reiniciar tu progreso.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
