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
        <div className="fixed bottom-24 right-6 bg-white rounded-lg shadow-2xl w-95 max-h-100 overflow-y-auto z-40 p-6 border-l-4 border-blue-600">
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
              <p className="text-gray-900">Elige entre "Pensum Antiguo" o "Pensum 2025-2". Se mostrarán todos los cursos ordenados por semestres.</p>
            </div>

            {/* Step 2 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">2️⃣ Marca cursos como completados</h4>
              <p className="text-gray-900">Haz clic en un curso <span className="font-semibold text-blue-600">azul</span> para marcarlo como completado. Se pondrá <span className="font-semibold text-green-600">verde</span> y desbloqueará los cursos que dependen de él.</p>
            </div>

            {/* Step 3 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">3️⃣ Marca semestres completos rápidamente</h4>
              <p className="text-gray-900">En la barra de cada semestre, encontrarás un checkbox. Haz click para marcar o desmarcar todos los cursos del semestre al instante. La caja se pone verde cuando está completo.</p>
            </div>

            {/* Step 4 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">4️⃣ Arrastra cursos entre semestres</h4>
              <p className="text-gray-900">Presiona el ícono <span className="font-semibold">⋮</span> en un curso y arrastra para moverlo a otro semestre. Los prerrequisitos se validan automáticamente.</p>
            </div>

            {/* Step 5 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">5️⃣ Monitorea tu progreso</h4>
              <p className="text-gray-900">El panel flotante en la esquina inferior izquierda muestra tu progreso. Haz clic en el botón con el ícono <svg className="inline h-3 w-3 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg> para expandir o colapsar la información detallada.</p>
            </div>

            {/* Step 6 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">6️⃣ Gestiona homologaciones</h4>
              <p className="text-gray-900">Usa el botón "<svg className="inline h-3 w-3 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg> Homologaciones" en la barra superior para marcar cursos completados fuera del plan y gestionar equivalencias.</p>
            </div>

            {/* Step 7 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">7️⃣ Consulta dudas sobre electivas</h4>
              <p className="text-gray-900">El botón "<svg className="inline h-3 w-3 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Dudas sobre electivas"  te lleva a información oficial sobre CLES, electivas de ciencias e ingeniería, y electivas profesionales.</p>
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
                  <span>Disponible (prerrequisitos listos)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-gray-300 border border-gray-400 rounded"></div>
                  <span>Bloqueado (faltan prerrequisitos)</span>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 mt-4">
              <h4 className="font-semibold text-gray-900 mb-2">Significado de anotaciones:</h4>
                <p className="text-amber-700">
                  <span className="font-bold">?</span> = Materia opcional (elige una)
                </p>
                <p className="text-purple-700">
                  <span className="font-bold">CLE</span> = Cuenta como CLE
                </p>
                <p className="text-green-700">
                  <span className="font-bold">ELEC</span> = Cuenta como Electiva Prof.
                </p>
            </div>

            {/* Extra tip */}
            <div className="border-t pt-4 mt-4">
            <h4 className="font-semibold text-gray-900 mb-2">Tips:</h4> 
              <ul className="text-gray-900 list-disc list-inside">
                <li>Arrastra cursos sin afectar el pensum oficial</li>
                <li>No puedes mover cursos antes de sus requisitos</li>
                <li>Usa "Limpiar todos" para desmarcar cursos completados</li>
                <li>Usa "Restablecer orden" para volver al layout original</li>
                <li>En caso de bugs, usa el botón "Restablecer todo" que está en el menú principal</li>
                <li>Tus cambios se guardan automáticamente en local</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
