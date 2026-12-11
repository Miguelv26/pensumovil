'use client'

import { useId, useState } from 'react'
import type { AreaProgress } from '@/lib/areaProgress'
import type { CourseAccent } from '@/lib/courseAccents'

type Props = {
  areas: AreaProgress[]
  // Colores por area (clave normalizada), los mismos del panel de "Áreas"; si un area no tiene
  // color propio, la barra usa el color del progreso general.
  areaAccents?: Record<string, CourseAccent>
  theme: 'dark' | 'light'
  // Abierta si el estudiante nunca la ha abierto ni cerrado (en el panel lateral hay espacio).
  defaultOpen?: boolean
}

// Preferencia de este navegador: si el estudiante dejo la seccion abierta, se abre igual la proxima vez.
const OPEN_STORAGE_KEY = 'prereq-radar-area-progress-open'

function readOpenPreference(defaultOpen: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(OPEN_STORAGE_KEY)
    return stored === null ? defaultOpen : stored === '1'
  } catch {
    return defaultOpen
  }
}

function saveOpenPreference(open: boolean) {
  try {
    window.localStorage.setItem(OPEN_STORAGE_KEY, open ? '1' : '0')
  } catch {
    // Sin almacenamiento: la seccion solo vuelve a su estado por defecto.
  }
}

export default function AreaProgressSection({ areas, areaAccents, theme, defaultOpen = false }: Readonly<Props>) {
  const isDark = theme === 'dark'
  const listId = useId()
  const [open, setOpen] = useState(() => readOpenPreference(defaultOpen))
  if (areas.length === 0) return null

  const completeCount = areas.filter(area => area.completedCredits >= area.totalCredits).length
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  // Resumen plegado: las areas con mas creditos pendientes primero.
  const mostPending = [...areas]
    .filter(area => area.completedCredits < area.totalCredits)
    .sort((a, b) => (b.totalCredits - b.completedCredits) - (a.totalCredits - a.completedCredits))
    .slice(0, 2)
    .map(area => `${area.label} (${area.totalCredits - area.completedCredits} cr)`)

  const toggleOpen = () => {
    setOpen(!open)
    saveOpenPreference(!open)
  }

  return (
    <div data-testid="area-progress" className={`mt-2 border-t pt-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls={listId}
        className={`-mx-1 block min-h-[32px] w-[calc(100%+0.5rem)] rounded-md px-1 py-1 text-left transition ${
          isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-200/60'
        }`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Avance por área</span>
          <span className={`flex items-center gap-1.5 text-xs font-semibold tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {completeCount} de {areas.length} completas
            <svg
              className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
            </svg>
          </span>
        </span>
        {!open && (
          <span className={`mt-0.5 block truncate text-[11px] ${muted}`}>
            {mostPending.length > 0 ? `Más te falta en: ${mostPending.join(', ')}` : 'Completaste todas las áreas'}
          </span>
        )}
      </button>

      <ul id={listId} hidden={!open} className="mt-1 space-y-1.5">
        {areas.map(area => {
          const percent = area.totalCredits > 0 ? Math.round((area.completedCredits / area.totalCredits) * 100) : 0
          const done = area.completedCredits >= area.totalCredits
          const accent = areaAccents?.[area.key]
          return (
            <li key={area.key}>
              <div className="flex items-baseline justify-between gap-2 text-xs leading-4">
                <span className={`truncate font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`} title={area.label}>
                  {area.label}
                </span>
                <span className={`flex-shrink-0 tabular-nums ${done ? (isDark ? 'text-emerald-300' : 'text-emerald-700') : muted}`}>
                  {area.completedCredits} de {area.totalCredits} cr
                </span>
              </div>
              <div
                className={`mt-1 h-1 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}
                role="progressbar"
                aria-label={`Avance en ${area.label}`}
                aria-valuemin={0}
                aria-valuemax={area.totalCredits}
                aria-valuenow={area.completedCredits}
              >
                <div
                  className={`h-1 rounded-full transition-all ${accent ? '' : done ? 'bg-emerald-500' : 'bg-amber-400'}`}
                  style={{ width: `${percent}%`, ...(accent ? { backgroundColor: accent.border } : {}) }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
