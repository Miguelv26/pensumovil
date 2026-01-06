'use client'

import { useState, useMemo, useEffect } from 'react'
import { getOldEquivalents } from '@/lib/homologations'
import homologationsData from '@/data/homologations.json'

export default function HomologationsViewer() {
  const [selectedNew, setSelectedNew] = useState<string>('')
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const updateTheme = () => {
      const root = document.documentElement
      setIsDark(root.classList.contains('dark') || root.classList.contains('theme-dark'))
    }
    updateTheme()
    const observer = new MutationObserver(updateTheme)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const palette = isDark
    ? {
        surface: '#0f172a',
        surface2: '#111827',
        border: '#1f2937',
        text: '#e2e8f0',
        muted: '#cbd5e1',
        accentBg: 'rgba(59,130,246,0.12)',
        accentBorder: '#1d4ed8',
        listBg: 'rgba(59,130,246,0.18)',
        listBorder: '#3b82f6',
        arrow: '#93c5fd',
      }
    : {
        surface: '#ffffff',
        surface2: '#f8fafc',
        border: '#e2e8f0',
        text: '#0f172a',
        muted: '#475569',
        accentBg: '#eff6ff',
        accentBorder: '#bfdbfe',
        listBg: '#e0f2fe',
        listBorder: '#3b82f6',
        arrow: '#2563eb',
      }

  const newCourses = useMemo(() => Object.keys(homologationsData.newToOld).sort(), [])

  const oldEquivalents = selectedNew ? getOldEquivalents(selectedNew) : []

  const getNewCourseName = (code: string) => (homologationsData.newCourseNames as Record<string, string>)?.[code] || code
  const getOldCourseName = (code: string) => (homologationsData.oldCourseNames as Record<string, string>)?.[code] || code

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-6">
      <div
        className="rounded-xl shadow-lg p-4 md:p-6 overflow-x-auto"
        style={{
          WebkitOverflowScrolling: 'touch',
          backgroundColor: palette.surface,
          border: `1px solid ${palette.border}`,
        }}
      >
        <h1 className="text-2xl md:text-3xl font-bold mb-4" style={{ color: palette.text }}>
          Homologaciones
        </h1>
        <p className="text-sm md:text-base mb-6 md:mb-8" style={{ color: palette.muted }}>
          Consulta qué materias del pensum antiguo puedes homologar con cada materia del pensum nuevo (2025-2).
        </p>

        <div
          className="rounded-lg p-4 md:p-6 min-w-[280px]"
          style={{
            backgroundColor: palette.accentBg,
            border: `1px solid ${palette.accentBorder}`,
          }}
        >
          <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4" style={{ color: palette.text }}>
            Pensum Nuevo → Pensum Viejo
          </h2>

          <label className="block text-xs md:text-sm font-medium mb-2" style={{ color: palette.muted }}>
            Selecciona un curso del pensum nuevo:
          </label>
          <select
            value={selectedNew}
            onChange={(e) => setSelectedNew(e.target.value)}
            className="w-full p-2 md:p-3 text-sm md:text-base rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
            style={{
              backgroundColor: palette.surface,
              color: palette.text,
              border: `1px solid ${palette.accentBorder}`,
            }}
          >
            <option value="">-- Elige un curso --</option>
            {newCourses.map((code) => (
              <option key={code} value={code}>
                {code} · {getNewCourseName(code)}
              </option>
            ))}
          </select>

          {selectedNew && (
            <div
              className="mt-4 md:mt-6 p-3 md:p-4 rounded-lg"
              style={{
                backgroundColor: palette.surface2,
                border: `1px solid ${palette.accentBorder}`,
              }}
            >
              <h3 className="text-sm md:text-base font-semibold mb-2 md:mb-3" style={{ color: palette.text }}>
                Equivalentes en pensum viejo:
              </h3>
              {oldEquivalents.length > 0 ? (
                <ul className="space-y-2">
                  {oldEquivalents.map((code) => (
                    <li
                      key={code}
                      className="flex items-start gap-2 md:gap-3 p-2 md:p-3 rounded border-l-4"
                      style={{
                        backgroundColor: palette.listBg,
                        borderColor: palette.listBorder,
                      }}
                    >
                      <span className="font-bold text-sm md:text-base" style={{ color: palette.arrow }}>
                        →
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm md:text-base break-words" style={{ color: palette.text }}>
                          {code}
                        </div>
                        <div className="text-xs md:text-sm break-words" style={{ color: palette.muted }}>
                          {getOldCourseName(code)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: palette.muted }} className="italic">
                  No tiene equivalencias registradas.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
