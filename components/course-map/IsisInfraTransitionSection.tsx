'use client'

import { useId, useState } from 'react'
import {
  BOX_3302_ALTERNATIVES,
  BOX_3302_CODE,
  BOX_3302_NAME,
  INFRA_COURSE_NAMES,
  SCENARIO_ROUTES,
  SCENARIO_SUMMARIES,
  type InfraScenario,
} from '@/lib/isisInfraTransition'

export type IsisInfraTransitionData = {
  scenario: InfraScenario
  box3302Open: boolean
  box3302Course: string
  seen1404or3302: boolean
  onSelectScenario: (scenario: InfraScenario) => void
  onSelectBox3302Course: (code: string) => void
  onToggleSeen1404or3302: (value: boolean) => void
  onOpenQuestions: () => void
}

// Preferencia de este navegador, como "Requisitos de grado" y "Avance por área": la seccion queda
// abierta o plegada como la dejo el estudiante. Plegada por defecto: el cuestionario de entrada ya
// la explica la primera vez.
const OPEN_STORAGE_KEY = 'prereq-radar-infra-transition-open'

function readOpenPreference(): boolean {
  try {
    return window.localStorage.getItem(OPEN_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function saveOpenPreference(open: boolean) {
  try {
    window.localStorage.setItem(OPEN_STORAGE_KEY, open ? '1' : '0')
  } catch {
    // Sin almacenamiento: la seccion vuelve a quedar plegada.
  }
}

/** Seccion "Transicion DISC" del panel de progreso (solo pensum antiguo de Sistemas). */
export default function IsisInfraTransitionSection({ data, theme }: { data: IsisInfraTransitionData; theme: 'dark' | 'light' }) {
  const { scenario, box3302Open, box3302Course, seen1404or3302, onSelectScenario, onSelectBox3302Course, onToggleSeen1404or3302, onOpenQuestions } = data
  const pairPeer = box3302Course === 'ISIS-3710' ? 'ISIS-3425' : box3302Course === 'ISIS-3425' ? 'ISIS-3710' : null
  const isDark = theme === 'dark'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const strong = isDark ? 'text-slate-200' : 'text-slate-700'
  const contentId = useId()
  // Nombre propio del grupo de opciones: la seccion se pinta en el panel lateral y en la hoja de
  // celular, y con el mismo nombre el navegador solo deja marcada una de las dos copias.
  const radioName = useId()
  const [open, setOpen] = useState(readOpenPreference)
  const toggleOpen = () => {
    setOpen(!open)
    saveOpenPreference(!open)
  }
  const boxSummary = box3302Open ? `caja de ISIS-3302 con ${box3302Course}` : 'caja de ISIS-3302 solo con ISIS-3302'

  return (
    <section
      aria-label="Transición al pensum nuevo del DISC"
      className={`mt-2 border-t pt-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}
    >
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls={contentId}
        className={`-mx-1 block min-h-[32px] w-[calc(100%+0.5rem)] rounded-md px-1 py-1 text-left transition ${
          isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-200/60'
        }`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className={`text-xs font-bold ${strong}`}>Transición DISC (infraestructura)</span>
          <span className="flex items-center gap-1.5">
            <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${isDark ? 'bg-teal-500/30 text-teal-100' : 'bg-teal-600 text-white'}`}>
              Escenario {scenario}
            </span>
            <svg
              className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''} ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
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
            Ruta: {SCENARIO_ROUTES[scenario].join(', ')} · {boxSummary}
          </span>
        )}
      </button>

      <div
        id={contentId}
        hidden={!open}
        className={`mt-1 rounded-lg border p-2 ${isDark ? 'border-teal-500/30 bg-teal-500/5' : 'border-teal-200 bg-teal-50/60'}`}
      >
      <fieldset className="space-y-1">
        <legend className={`mb-1 text-[11px] ${muted}`}>¿Qué cursos de infraestructura del pensum antiguo viste?</legend>
        {([1, 2, 3] as InfraScenario[]).map(option => (
          <label key={option} className={`flex cursor-pointer items-start gap-2 rounded-md px-1 py-0.5 text-[11px] leading-snug ${strong} ${option === scenario ? (isDark ? 'bg-teal-500/15' : 'bg-white ring-1 ring-teal-200') : ''}`}>
            <input
              type="radio"
              name={radioName}
              className="mt-0.5"
              checked={option === scenario}
              onChange={() => onSelectScenario(option)}
            />
            <span><span className="font-bold">Escenario {option}:</span> {SCENARIO_SUMMARIES[option]}</span>
          </label>
        ))}
      </fieldset>
      <p className={`mt-1 text-[11px] leading-snug ${muted}`}>
        Los cursos que el escenario da por vistos quedan aprobados y bloqueados en el mapa; los que no viste no aparecen.
      </p>

      <p className={`mt-2 text-[11px] font-bold ${strong}`}>Tu ruta de infraestructura:</p>
      <ol className="mt-1 space-y-1">
        {SCENARIO_ROUTES[scenario].map(code => {
          const isNew = code === 'ISIS-1311' || code === 'ISIS-2311' || code === 'ISIS-3311'
          return (
            <li key={code} className={`flex items-center gap-1.5 rounded-md border px-1.5 py-1 text-[11px] ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
              <span className={`font-bold ${strong}`}>{code}</span>
              <span className={`min-w-0 flex-1 truncate ${muted}`}>{INFRA_COURSE_NAMES[code]}</span>
              {isNew && <span className="rounded bg-indigo-500 px-1 text-[9px] font-bold uppercase leading-[14px] text-white">Nuevo</span>}
            </li>
          )
        })}
      </ol>

      <div className={`mt-2 rounded-md border px-1.5 py-1.5 text-[11px] leading-snug ${box3302Open ? (isDark ? 'border-emerald-500/40 text-emerald-100' : 'border-emerald-300 bg-emerald-50 text-emerald-900') : (isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500')}`}>
        <p className="font-bold">Caja de ISIS-3302 {BOX_3302_NAME}</p>
        {scenario === 1 && (
          <label className="mt-1 flex items-start gap-2">
            <input type="checkbox" className="mt-0.5" checked={seen1404or3302} onChange={(event) => onToggleSeen1404or3302(event.target.checked)} />
            <span>Ya había visto ISIS-1404 o ISIS-3302 antes de la transición</span>
          </label>
        )}
        {box3302Open ? (
          <>
            <label className="mt-1 block">
              <span className="mb-0.5 block">¿Con qué curso la vas a cumplir?</span>
              <select
                value={box3302Course}
                onChange={(event) => onSelectBox3302Course(event.target.value)}
                className={`w-full rounded border px-1 py-1 text-[11px] ${isDark ? 'border-slate-600 bg-slate-900 text-slate-100' : 'border-emerald-300 bg-white text-slate-800'}`}
              >
                <option value={BOX_3302_CODE}>{BOX_3302_CODE} {BOX_3302_NAME}</option>
                {BOX_3302_ALTERNATIVES.map(alt => <option key={alt.code} value={alt.code}>{alt.code} {alt.name}</option>)}
              </select>
            </label>
            <p className="mt-1">El curso que elijas ocupa la casilla de ISIS-3302 en el mapa: un curso solo cumple una casilla.</p>
            {pairPeer && (
              <p className="mt-1 font-semibold">{box3302Course} ya no cuenta como tu opción entre Web y Sistemas Empresariales: {pairPeer} queda obligatoria.</p>
            )}
          </>
        ) : (
          <p className="mt-0.5">Solo se cumple con ISIS-3302{scenario === 1 ? ' (ya habías visto ISIS-1404 o ISIS-3302).' : ' (ya viste ISIS-1304).'}</p>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenQuestions}
        className={`mt-2 w-full rounded-md px-2 py-1.5 text-xs font-semibold transition ${
          isDark ? 'bg-teal-500/20 text-teal-100 hover:bg-teal-500/30' : 'bg-white text-teal-800 ring-1 ring-teal-200 hover:bg-teal-50'
        }`}
      >
        Ver los 3 escenarios
      </button>
      </div>
    </section>
  )
}
