'use client'

import { useState, useEffect } from 'react'

export default function HelpPanel() {
  const [isOpen, setIsOpen] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    const storedTheme = typeof window !== 'undefined' ? localStorage.getItem('prereq-radar-theme') : null
    const prefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    const next = storedTheme === 'dark' || (!storedTheme && prefersDark) ? 'dark' : 'light'
    setTheme(next)

    const handleThemeChange = () => {
      const isDark = document.documentElement.classList.contains('dark')
      setTheme(isDark ? 'dark' : 'light')
    }

    const observer = new MutationObserver(handleThemeChange)
    observer.observe(document.documentElement, { attributes: true })

    return () => observer.disconnect()
  }, [])

  return (
    <>
      {/* Help Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 rounded-full w-14 h-14 flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110 z-40 font-bold text-xl ${
          theme === 'dark'
            ? 'bg-blue-700 hover:bg-blue-600 text-white'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
        title="Ayuda"
      >
        ?
      </button>

      {/* Help Panel */}
      {isOpen && (
        <div className={`fixed bottom-24 right-6 rounded-lg shadow-2xl w-90 max-h-100 overflow-y-auto z-40 p-6 border-l-4 ${
          theme === 'dark'
            ? 'bg-slate-900 border-blue-500 text-gray-100'
            : 'bg-white border-blue-600 text-gray-700'
        }`}>
          <div className="flex justify-between items-center mb-4">
            <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>¿Cómo usar PensuMovil?</h3>
            <button
              onClick={() => setIsOpen(false)}
              className={`font-bold ${theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-500 hover:text-gray-700'}`}
            >
              ✕
            </button>
          </div>

          <div className="space-y-4 text-sm">
            {/* Step 1 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>1️⃣ Selecciona tu pensum</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>Elige entre "Pensum Antiguo" o "Pensum 2025-2". Se mostrarán todos los cursos ordenados por semestres.</p>
            </div>

            {/* Step 2 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>2️⃣ Marca cursos como completados</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>Haz clic en un curso <span className="font-semibold text-blue-400">azul</span> para marcarlo como completado. Se pondrá <span className="font-semibold text-green-400">verde</span> y desbloqueará los cursos que dependen de él.</p>
            </div>

            {/* Step 3 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>3️⃣ Marca semestres completos rápidamente</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>En la barra de cada semestre, encontrarás un checkbox. Haz click para marcar o desmarcar todos los cursos del semestre al instante. La caja se pone verde cuando está completo.</p>
            </div>

            {/* Step 4 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>4️⃣ Arrastra cursos entre semestres</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>
                Presiona el ícono <span className="font-semibold">⋮</span> en un curso y arrastra para moverlo a otro semestre.
                La validación considera <span className="font-semibold">prerrequisitos</span> y <span className="font-semibold">correquisitos</span>:
                los prerrequisitos deben quedar antes; los correquisitos pueden ir al mismo semestre o después, nunca antes.
                Si un movimiento no es válido, verás una alerta con el <span className="font-semibold">curso específico que bloquea</span>.
              </p>
            </div>

            {/* Step 5 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>5️⃣ Monitorea tu progreso</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>El panel flotante en la esquina inferior izquierda muestra tu progreso. Haz clic en el botón con el ícono <svg className="inline h-3 w-3 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg> para expandir o colapsar la información detallada.</p>
            </div>

            {/* Step 6 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>6️⃣ Gestiona homologaciones</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>Usa el botón <svg className="inline h-3 w-3 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg> en la barra superior para marcar cursos completados fuera del plan y gestionar equivalencias.</p>
            </div>

            {/* Step 7 */}
            <div>
              <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>7️⃣ Consulta dudas sobre electivas</h4>
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>El botón <svg className="inline h-3 w-3 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> te lleva a información oficial sobre CLES, electivas de ciencias e ingeniería, electivas profesionales e información adicional del pensum (Cursos Tipo E y Tipo Épsilon).</p>
            </div>

            {/* Colors */}
            <div className={`border-t pt-4 mt-4 ${theme === 'dark' ? 'border-gray-700' : ''}`}>
              <h4 className={`font-semibold mb-2 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Significado de colores:</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-500 border-2 border-green-600 rounded"></div>
                  <span>Completado</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded border-2 ${
                    theme === 'dark'
                      ? 'bg-blue-900 border-blue-400'
                      : 'bg-blue-200 border-blue-500'
                  }`}></div>
                  <span>Disponible (prerrequisitos listos)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-4 h-4 rounded border-2 ${
                    theme === 'dark'
                      ? 'bg-gray-600 border-gray-500'
                      : 'bg-gray-300 border-gray-400'
                  }`}></div>
                  <span>Bloqueado (faltan prerrequisitos)</span>
                </div>
              </div>
            </div>

            <div className={`border-t pt-4 mt-4 ${theme === 'dark' ? 'border-gray-700' : ''}`}>
              <h4 className={`font-semibold mb-2 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Significado de anotaciones (Pensum Antiguo):</h4>
                <p className={`${theme === 'dark' ? 'text-amber-400' : 'text-amber-700'}`}>
                  <span className="font-bold">?</span> = Materia opcional (elige una)
                </p>
                <p className={`${theme === 'dark' ? 'text-purple-400' : 'text-purple-700'}`}>
                  <span className="font-bold">CLE</span> = Cuenta como CLE
                </p>
                <p className={`${theme === 'dark' ? 'text-green-400' : 'text-green-700'}`}>
                  <span className="font-bold">ELEC</span> = Cuenta como Electiva Prof.
                </p>
                <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>
                  <span
                    className="inline-block align-middle rounded px-2 py-0.5 text-xs font-bold text-white bg-blue-600 shadow-sm mr-2"
                    title="Homologado con [código nuevo]"
                  >
                    → XXXX-XXXX
                  </span>
                  = Este curso está siendo <span className="font-semibold">homologado</span> por un curso del pensum nuevo. El curso nuevo y sus créditos válidos se muestran dentro del badge.
                </p>
                
                <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>
                  <span
                    className="inline-block align-middle rounded px-2 py-0.5 text-xs font-bold text-white bg-orange-600 shadow-sm mr-2"
                    title="Reemplazado con [código]"
                  >
                    → XXXX-XXXX
                  </span>
                  = Este curso está siendo <span className="font-semibold">reemplazado</span> por un curso. El curso que está reemplazando al otro y sus créditos válidos son mostrados dentro del badge.
                </p>
            </div>

            {/* Semestres y tips */}
            <div className={`border-t pt-4 mt-4 ${theme === 'dark' ? 'border-gray-700' : ''}`}>
              <h4 className={`font-semibold mb-2 ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Semestres y tips:</h4>
              <ul className={`list-disc list-inside ${theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}`}>
                <li>Botón <span className="font-semibold">+</span> para agregar semestres manualmente en caso de ser necesario.</li>
                <li>Elimina semestres personalizados cuando estén vacíos.</li>
                <li><span className="font-semibold">Intersemestrales:</span> Haz clic en el título del semestre para marcarlo como "Intersemestral". Cambiará a color <span className={`font-semibold ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>esmeralda</span> y la numeración se ajustará automáticamente (saltando el intersemestral). No afecta la lógica académica.</li>
                <li>El límite depende del pensum: <span className="font-semibold">21 créditos</span> para el Pensum de 2025-2 y <span className="font-semibold">25 créditos</span> para el Pensum Antiguo (Teniendo en cuenta que ese límite tiene sus reglas que están específicadas en la sección de dudas). Si te pasas, se bloquea y te indica el semestre.</li>
                <li>Ten cuidado al mover cursos ya que pueden moverse otros cursos automáticamente para mantener el orden de prerrequisitos.</li>
                <li>Usa <span className="font-semibold">∅</span> para desmarcar cursos completados y <span className="font-semibold">↻</span> para volver al layout original.</li>
                <li>Semestres personalizados que estén vacíos pueden moverse entre columnas usando los botones <span className="font-semibold">◀</span> y <span className="font-semibold">▶</span> en su encabezado.</li>
                <li>Tus cambios se guardan automáticamente en local.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
