'use client'

import { useState, useMemo, useEffect } from 'react'
import { getOldEquivalents, type Homologations } from '@/lib/homologations'

type Props = {
  data?: Homologations
  storageKey?: string
  sourceViewLabel?: string
  targetViewLabel?: string
  title?: string
  description?: string
}

export default function HomologationsViewer({
  data,
  sourceViewLabel = 'Vista de referencia',
  targetViewLabel = 'Vista relacionada',
  title,
  description,
}: Props) {
  const [selectedNew, setSelectedNew] = useState<string>('')
  const [isDark, setIsDark] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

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

  const newCourses = useMemo(() => (data ? Object.keys(data.newToOld).sort() : []), [data])

  const oldEquivalents = selectedNew && data ? getOldEquivalents(data, selectedNew) : []

  const resolvedTitle = title ?? 'Homologaciones'
  const resolvedDescription = description ?? `Consulta qué materias de ${targetViewLabel} puedes homologar con cada materia de ${sourceViewLabel}.`

  const getNewCourseName = (code: string) => data?.newCourseNames?.[code] || code
  const getOldCourseName = (code: string) => data?.oldCourseNames?.[code] || code

  if (!data) {
    return <div className="p-6">Cargando homologaciones...</div>
  }

  if (!mounted) {
    return <div className="p-6">Inicializando...</div>
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      <div
        className="rounded-xl shadow-lg p-4 overflow-x-auto"
        style={{
          WebkitOverflowScrolling: 'touch',
          backgroundColor: palette.surface,
          border: `1px solid ${palette.border}`,
        }}
      >
        <h1 className="text-2xl font-bold mb-4" style={{ color: palette.text }}>
          {resolvedTitle}
        </h1>
        <p className="text-base mb-6" style={{ color: palette.muted }}>
          {resolvedDescription}
        </p>

        <div
          className="rounded-lg p-4 min-w-[280px]"
          style={{
            backgroundColor: palette.accentBg,
            border: `1px solid ${palette.accentBorder}`,
          }}
        >
          <h2 className="text-lg font-semibold mb-3" style={{ color: palette.text }}>
            {sourceViewLabel} → {targetViewLabel}
          </h2>

          <label className="block text-xs font-medium mb-2" style={{ color: palette.muted }}>
            Selecciona un curso de {sourceViewLabel}:
          </label>
          <select
            value={selectedNew}
            onChange={(e) => setSelectedNew(e.target.value)}
            className="w-full p-2 text-base rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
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
              className="mt-4 p-3 rounded-lg"
              style={{
                backgroundColor: palette.surface2,
                border: `1px solid ${palette.accentBorder}`,
              }}
            >
              <h3 className="text-base font-semibold mb-2" style={{ color: palette.text }}>
                Equivalentes en {targetViewLabel}:
              </h3>
              {oldEquivalents.length > 0 ? (
                <ul className="space-y-2">
                  {oldEquivalents.map((code) => (
                    <li
                      key={code}
                      className="flex items-start gap-2 p-2 rounded border-l-4"
                      style={{
                        backgroundColor: palette.listBg,
                        borderColor: palette.listBorder,
                      }}
                    >
                      <span className="font-bold text-base" style={{ color: palette.arrow }}>
                        →
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-base break-words" style={{ color: palette.text }}>
                          {code}
                        </div>
                        <div className="text-xs break-words" style={{ color: palette.muted }}>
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
