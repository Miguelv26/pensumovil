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
              <h4 className="font-semibold text-gray-900 mb-1">2️⃣ Marca cursos como completados</h4>
              <p className="text-gray-600">Haz clic en un curso <span className="font-semibold text-blue-600">azul</span> para marcarlo como completado. Se pondrá <span className="font-semibold text-green-600">verde</span> y desbloqueará los cursos que dependen de él.</p>
            </div>

            {/* Step 3 - NEW */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">3️⃣ Arrastra cursos entre semestres</h4>
              <p className="text-gray-600">Presiona el ícono <span className="font-semibold">⋮</span> en un curso y arrastra para moverlo a otro semestre. Los prerrequisitos se validan automáticamente.</p>
            </div>

            {/* Step 4 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">4️⃣ Monitorea tu progreso</h4>
              <p className="text-gray-600">Haz clic en "Info" para ver créditos completados, cursos disponibles, bloqueados, y opciones de homologación.</p>
            </div>

            {/* Step 5 - NEW */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">5️⃣ Gestiona homologaciones</h4>
              <p className="text-gray-600">En el panel izquierdo, marca cursos completados fuera del plan y homologalos. Gestiona equivalencias entre versiones del pensum.</p>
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
              </div>
            </div>

            {/* Extra tip */}
            <div className="bg-blue-50 p-3 rounded border-l-2 border-blue-500 space-y-2">
              <p className="text-xs text-blue-900">
                <strong>Tips:</strong>
              </p>
              <ul className="text-xs text-blue-900 space-y-1 list-disc list-inside">
                <li>Arrastra cursos sin afectar el pensum oficial</li>
                <li>No puedes mover cursos antes de sus requisitos</li>
                <li>Usa "Restablecer orden" para volver al layout original</li>
                <li>Usa "Limpiar todos" para desmarcar todos los cursos completados</li>
                <li>En caso de bugs/errores, usa el botón "Resetear todos los datos" que está en el menú principal</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
