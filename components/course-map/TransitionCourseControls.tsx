'use client'

import {
  TRANSITION_CBU_AREA_LABELS,
  type TransitionCbuArea,
  type TransitionChoices,
} from '@/lib/generalEducationTransition'
import type { Course } from '@/lib/types'

const AREAS = Object.keys(TRANSITION_CBU_AREA_LABELS) as TransitionCbuArea[]

type AreaPickerProps = {
  value: TransitionCbuArea | null
  onChange: (area: TransitionCbuArea) => void
  theme: 'dark' | 'light'
}

function AreaPicker({ value, onChange, theme }: AreaPickerProps) {
  const isDark = theme === 'dark'
  return (
    <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Área del CBU">
      {AREAS.map(area => (
        <button
          key={area}
          type="button"
          role="radio"
          aria-checked={value === area}
          onClick={() => onChange(area)}
          className={`min-h-[40px] rounded-lg border px-3 py-2 text-left text-sm transition ${
            value === area
              ? 'border-indigo-500 bg-indigo-500 font-semibold text-white'
              : (isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800' : 'border-slate-200 bg-white hover:bg-slate-50')
          }`}
        >
          {TRANSITION_CBU_AREA_LABELS[area]}
        </button>
      ))}
    </div>
  )
}

/** Modal que pide el area de un CBU de libre eleccion al marcarlo como aprobado. */
export function TransitionAreaModal({ course, onChoose, onClose, theme }: { course: Course; onChoose: (area: TransitionCbuArea) => void; onClose: () => void; theme: 'dark' | 'light' }) {
  const isDark = theme === 'dark'
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Área de ${course.code}`}
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-sm space-y-3 rounded-t-2xl border p-4 sm:rounded-2xl ${isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}
      >
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{course.code}</p>
          <h2 className="text-base font-bold">¿De qué área era este CBU?</h2>
          <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            La transición pide CBU en al menos 2 áreas distintas. Con el área sabemos si ya la cumples.
          </p>
        </div>
        <AreaPicker value={null} onChange={onChoose} theme={theme} />
        <button type="button" onClick={onClose} className={`w-full rounded-lg px-3 py-2 text-xs font-semibold ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          Ahora no
        </button>
      </div>
    </div>
  )
}

type TransitionCourseControlsProps = {
  course: Course
  completed: boolean
  role: 'cbu' | 'colombia-comun' | 'escritura-2' | null
  freeChoice: boolean
  choices: TransitionChoices
  onChange: (update: (choices: TransitionChoices) => TransitionChoices) => void
  theme: 'dark' | 'light'
}

/** Controles de la transicion 2026-20 en el panel de detalle de un curso (pensums antiguos). */
export default function TransitionCourseControls({ course, completed, role, freeChoice, choices, onChange, theme }: TransitionCourseControlsProps) {
  const isDark = theme === 'dark'
  const box = `rounded-lg border p-2.5 text-xs ${isDark ? 'border-indigo-500/30 bg-indigo-500/5 text-slate-200' : 'border-indigo-200 bg-indigo-50/60 text-slate-700'}`
  const note = course.transitionNote

  if (role === 'escritura-2' && !completed) {
    return (
      <div className={box}>
        <p className="mb-1 font-bold">Transición 2026-20</p>
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={choices.escritura2026}
            onChange={(event) => onChange(current => ({ ...current, escritura2026: event.target.checked }))}
          />
          <span>La estoy viendo (o la vi) en 2026-19 o 2026-20. Si no, se cumple con Pensar, Comunicar y Colaborar.</span>
        </label>
      </div>
    )
  }

  if ((role === 'cbu' || role === 'colombia-comun') && completed) {
    const kind = choices.cbuKind[course.code] ?? 'antiguo'
    const setKind = (value: 'antiguo' | 'nuevo') => onChange(current => {
      const cbuKind = { ...current.cbuKind }
      if (value === 'antiguo') delete cbuKind[course.code]
      else cbuKind[course.code] = value
      return { ...current, cbuKind }
    })
    return (
      <div className={`${box} space-y-2`}>
        <p className="font-bold">Transición 2026-20</p>
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Cuándo lo viste">
          {(['antiguo', 'nuevo'] as const).map(value => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={kind === value}
              onClick={() => setKind(value)}
              className={`min-h-[36px] rounded-md border px-2 py-1 font-semibold ${
                kind === value ? 'border-indigo-500 bg-indigo-500 text-white' : (isDark ? 'border-slate-700' : 'border-slate-300 bg-white')
              }`}
            >
              {value === 'antiguo' ? 'Antes de 2026-20 (2 cr)' : 'Desde 2026-20 (3 cr)'}
            </button>
          ))}
        </div>
        {freeChoice && (
          <div>
            <p className="mb-1 font-semibold">Área de este CBU</p>
            <AreaPicker
              value={choices.cbuArea[course.code] ?? null}
              onChange={(area) => onChange(current => ({ ...current, cbuArea: { ...current.cbuArea, [course.code]: area } }))}
              theme={theme}
            />
          </div>
        )}
      </div>
    )
  }

  if (note) {
    return (
      <div className={box}>
        <p className="mb-0.5 font-bold">Transición 2026-20</p>
        <p>{note}</p>
      </div>
    )
  }

  return null
}
