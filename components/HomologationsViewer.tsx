'use client'

import { useState, useMemo } from 'react'
import { getOldEquivalents } from '@/lib/homologations'
import homologationsData from '@/data/homologations.json'

export default function HomologationsViewer() {
  const [selectedNew, setSelectedNew] = useState<string>('')

  const newCourses = useMemo(() => Object.keys(homologationsData.newToOld).sort(), [])

  const oldEquivalents = selectedNew ? getOldEquivalents(selectedNew) : []

  const getNewCourseName = (code: string) => (homologationsData.newCourseNames as Record<string, string>)?.[code] || code
  const getOldCourseName = (code: string) => (homologationsData.oldCourseNames as Record<string, string>)?.[code] || code

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-6">
      <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
      <h1 className="text-2xl md:text-3xl font-bold mb-4 text-gray-800">Homologaciones</h1>
      <p className="text-sm md:text-base text-gray-600 mb-6 md:mb-8">
        Consulta qué materias del pensum antiguo puedes homologar con cada materia del pensum nuevo (2025-2).
      </p>

      <div className="border border-blue-200 rounded-lg p-4 md:p-6 bg-blue-50 min-w-[280px]">
        <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 text-blue-900">Pensum Nuevo → Pensum Viejo</h2>

        <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
          Selecciona un curso del pensum nuevo:
        </label>
        <select
          value={selectedNew}
          onChange={(e) => setSelectedNew(e.target.value)}
          className="w-full p-2 md:p-3 text-sm md:text-base border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
        >
          <option value="">-- Elige un curso --</option>
          {newCourses.map((code) => (
            <option key={code} value={code}>
              {code} · {getNewCourseName(code)}
            </option>
          ))}
        </select>

        {selectedNew && (
          <div className="mt-4 md:mt-6 p-3 md:p-4 bg-white border border-blue-200 rounded-lg">
            <h3 className="text-sm md:text-base font-semibold text-gray-800 mb-2 md:mb-3">Equivalentes en pensum viejo:</h3>
            {oldEquivalents.length > 0 ? (
              <ul className="space-y-2">
                {oldEquivalents.map((code) => (
                  <li key={code} className="flex items-start gap-2 md:gap-3 p-2 md:p-3 bg-blue-100 rounded border-l-4 border-blue-500">
                    <span className="text-blue-600 font-bold text-sm md:text-base">→</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-gray-800 text-sm md:text-base break-words">{code}</div>
                      <div className="text-xs md:text-sm text-gray-600 break-words">{getOldCourseName(code)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 italic">No tiene equivalencias registradas.</p>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
