'use client'

import { useId, useState } from 'react'
import type { GeneralEducationProgress } from '@/lib/generaleducationrequirements'
import type { ManualCheckId, ManualRequirement } from '@/lib/manualRequirements'
import TransitionChecklistSection, { type TransitionChecklistData } from './TransitionChecklistSection'

type GeneralEducationChecklistProps = {
  items: GeneralEducationProgress[]
  // Requisitos que no se pueden verificar contra el pensum y el estudiante marca a mano.
  manualItems?: ManualRequirement[]
  onToggleManualCheck?: (id: ManualCheckId) => void
  onOpenInfo?: () => void
  theme: 'dark' | 'light'
  // Solo pensums anteriores a 2026-20: reemplaza el item de CBU por la transicion.
  transition?: TransitionChecklistData | null
  // Abierta si el estudiante nunca la ha abierto ni cerrado (en el panel lateral hay espacio).
  defaultOpen?: boolean
}

/** Cuantos requisitos de grado se cumplen y cuales faltan (para el resumen y la barra superior). */
export function summarizeGeneralEducation(
  items: GeneralEducationProgress[],
  manualItems: ManualRequirement[] = [],
  transition?: TransitionChecklistData | null
) {
  const transitionMet = transition ? transition.evaluation.complete : null
  const metCount = items.filter(item => item.status !== 'pending').length + (transitionMet ? 1 : 0) + manualItems.filter(item => item.met).length
  const totalCount = items.length + (transition ? 1 : 0) + manualItems.length
  const pendingLabels = [
    ...(transition && !transitionMet ? ['Transición CBU'] : []),
    ...items.filter(item => item.status === 'pending').map(item => item.label),
    ...manualItems.filter(item => !item.met).map(item => item.label),
  ]
  return { metCount, totalCount, pendingLabels }
}

function describeProgress(item: GeneralEducationProgress): string {
  if (item.status === 'exempt') return 'Exento'
  if (item.unit === 'credits') return `${Math.min(item.completed, item.required)} de ${item.required} créditos`
  if (item.status === 'met') return 'Cumplido'
  if (item.required > 1) return `${item.completed} de ${item.required} cursos`
  return 'Pendiente'
}

function StatusIcon({ status, started, isDark }: { status: GeneralEducationProgress['status']; started: boolean; isDark: boolean }) {
  if (status === 'met') {
    return (
      <span className="mt-px flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500" aria-hidden="true">
        <svg className="h-2.5 w-2.5 text-white" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      </span>
    )
  }
  if (status === 'exempt') {
    return (
      <span className={`mt-px flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} aria-hidden="true">
        <span className={`h-0.5 w-2 rounded-full ${isDark ? 'bg-slate-300' : 'bg-white'}`} />
      </span>
    )
  }
  return (
    <span
      className={`mt-px h-4 w-4 flex-shrink-0 rounded-full border-2 ${
        started ? 'border-amber-400' : (isDark ? 'border-slate-600' : 'border-slate-300')
      }`}
      aria-hidden="true"
    />
  )
}

// Preferencia de este navegador: si el estudiante dejo la lista abierta, se abre igual la proxima vez.
const OPEN_STORAGE_KEY = 'prereq-radar-general-education-open'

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
    // Sin almacenamiento (modo privado o bloqueado): la lista solo vuelve a su estado por defecto.
  }
}

const STATUS_TEXT: Record<GeneralEducationProgress['status'], string> = {
  met: 'cumplido',
  pending: 'pendiente',
  exempt: 'exento',
}

export default function GeneralEducationChecklist({ items, manualItems = [], onToggleManualCheck, onOpenInfo, theme, transition, defaultOpen = false }: Readonly<GeneralEducationChecklistProps>) {
  const isDark = theme === 'dark'
  const listId = useId()
  // Plegada por defecto: abierta, la tarjeta queda mas alta que la barra de herramientas y empuja
  // el mapa hacia abajo. El resumen de pendientes queda visible igual.
  const [open, setOpen] = useState(() => readOpenPreference(defaultOpen))
  const { metCount, totalCount, pendingLabels } = summarizeGeneralEducation(items, manualItems, transition)
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  const toggleOpen = () => {
    setOpen(!open)
    saveOpenPreference(!open)
  }

  return (
    <div data-testid="general-education-checklist" className={`mt-3 border-t pt-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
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
          <span className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Requisitos de grado</span>
          <span className={`flex items-center gap-1.5 text-xs font-semibold tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {metCount} de {totalCount} cumplidos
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
            {pendingLabels.length > 0 ? `Pendientes: ${pendingLabels.join(', ')}` : 'Cumples todos los requisitos verificables'}
          </span>
        )}
      </button>

      <div id={listId} hidden={!open}>
        {transition && <TransitionChecklistSection data={transition} theme={theme} />}
        <ul className="mt-1 space-y-1.5">
          {items.map(item => {
            const detail = describeProgress(item)
            const showBar = item.unit === 'credits' && item.status !== 'exempt'
            const percent = item.required > 0 ? Math.min(100, Math.round((item.completed / item.required) * 100)) : 0
            const showMissingAreas = item.status === 'pending' && item.completed > 0 && (item.missingAreas?.length ?? 0) > 0

            return (
              <li key={item.requirement} className="flex items-start gap-2">
                <StatusIcon status={item.status} started={item.completed > 0} isDark={isDark} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs leading-4">
                    <span className={`truncate font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                      <span className="sr-only">{STATUS_TEXT[item.status]}: </span>
                      {item.label}
                    </span>
                    <span
                      className={`flex-shrink-0 tabular-nums ${
                        item.status === 'met'
                          ? (isDark ? 'text-emerald-300' : 'text-emerald-700')
                          : muted
                      }`}
                    >
                      {detail}
                    </span>
                  </div>
                  {showBar && (
                    <div className={`mt-1 h-1 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div
                        className={`h-1 rounded-full transition-all ${item.status === 'met' ? 'bg-emerald-500' : 'bg-amber-400'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  )}
                  {showMissingAreas && (
                    <p className={`mt-0.5 text-[11px] leading-snug ${muted}`}>
                      Falta un curso de: {item.missingAreas?.join(' · ')}
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>

        {manualItems.length > 0 && (
          <ul className="mt-1.5 space-y-1.5" data-testid="manual-requirements">
            {manualItems.map(item => (
              <li key={item.key} className="flex items-start gap-2">
                <StatusIcon status={item.met ? 'met' : 'pending'} started={item.checks.some(check => check.checked)} isDark={isDark} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs leading-4">
                  <span className={`font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                    <span className="sr-only">{item.met ? 'cumplido' : 'pendiente'}: </span>
                    {item.label}
                  </span>
                  <span className="flex flex-shrink-0 items-center gap-2">
                    {item.checks.map(check => (
                      <label key={check.id} className={`flex cursor-pointer items-center gap-1 text-[11px] ${check.checked ? (isDark ? 'text-emerald-300' : 'text-emerald-700') : muted}`}>
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5 cursor-pointer accent-emerald-500"
                          checked={check.checked}
                          onChange={() => onToggleManualCheck?.(check.id)}
                          aria-label={item.checks.length > 1 ? `${item.label}: ${check.label} curso` : item.label}
                        />
                        {check.label}
                      </label>
                    ))}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {manualItems.length > 0 && (
          <p className={`mt-2.5 rounded-lg px-2 py-1.5 text-[11px] leading-snug ${isDark ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500'}`}>
            Los que tienen casilla los marcas tú: no se pueden verificar con el mapa.
            {onOpenInfo && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={onOpenInfo}
                  className={`font-semibold underline underline-offset-2 ${isDark ? 'text-sky-300 hover:text-sky-200' : 'text-sky-700 hover:text-sky-800'}`}
                >
                  Ver información
                </button>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  )
}
