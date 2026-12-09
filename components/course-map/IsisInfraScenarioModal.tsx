'use client'

import { useState } from 'react'
import {
  BOX_3302_ALTERNATIVES,
  INFRA_COURSE_NAMES,
  SCENARIO_ROUTES,
  SCENARIO_SUMMARIES,
  type InfraScenario,
} from '@/lib/isisInfraTransition'

export type InfraAnswers = { seen1304: boolean; seen2203: boolean; seen1404or3302: boolean }

type Props = {
  initial: InfraAnswers
  onConfirm: (answers: InfraAnswers) => void
  onClose: () => void
  theme: 'dark' | 'light'
}

const scenarioOf = (answers: InfraAnswers): InfraScenario => (answers.seen1304 && answers.seen2203 ? 3 : answers.seen1304 ? 2 : 1)

/** Cuestionario corto del pensum antiguo: arma el escenario de infraestructura y la caja de ISIS-3302. */
export default function IsisInfraScenarioModal({ initial, onConfirm, onClose, theme }: Props) {
  const isDark = theme === 'dark'
  const [answers, setAnswers] = useState<InfraAnswers>(initial)
  const scenario = scenarioOf(answers)
  const boxOpen = !answers.seen1304 && !answers.seen1404or3302
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const card = isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'

  const questions: Array<{ key: keyof InfraAnswers; label: string; disabled?: boolean }> = [
    { key: 'seen1304', label: '¿Ya aprobaste ISIS-1304 Fundamentos de Infraestructura Tecnológica?' },
    { key: 'seen2203', label: '¿Ya aprobaste ISIS-2203 Infraestructura Computacional?', disabled: !answers.seen1304 },
    { key: 'seen1404or3302', label: '¿Ya aprobaste ISIS-1404 TI en las Organizaciones o ISIS-3302 Modelado, Simulación y Optimización?' },
  ]

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Transición al pensum nuevo del DISC"
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border p-4 text-sm sm:rounded-2xl ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-900'}`}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className={`text-[11px] font-bold uppercase tracking-wide ${isDark ? 'text-teal-300' : 'text-teal-700'}`}>Nuevo plan de estudios del DISC</p>
            <h2 className="text-lg font-bold">Cuéntanos qué cursos ya viste</h2>
            <p className={`text-xs ${muted}`}>Con esto armamos tu pensum con las reglas de transición para estudiantes antiguos.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className={`rounded-md px-2 py-1 ${muted}`}>✕</button>
        </div>

        <div className="space-y-2">
          {questions.map(question => (
            <div key={question.key} className={`flex items-center justify-between gap-3 rounded-lg border p-2.5 ${card} ${question.disabled ? 'opacity-50' : ''}`}>
              <p className="text-[13px]">{question.label}</p>
              <div className="flex flex-shrink-0 gap-1">
                {[true, false].map(value => {
                  const selected = answers[question.key] === value
                  return (
                    <button
                      key={String(value)}
                      type="button"
                      disabled={question.disabled}
                      onClick={() => setAnswers(current => ({ ...current, [question.key]: value, ...(question.key === 'seen1304' && !value ? { seen2203: false } : {}) }))}
                      className={`rounded-md px-3 py-1 text-xs font-semibold ${selected ? 'bg-teal-600 text-white' : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')}`}
                    >
                      {value ? 'Sí' : 'No'}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {([1, 2, 3] as InfraScenario[]).map(option => {
            const active = option === scenario
            return (
              <div
                key={option}
                className={`rounded-lg border p-2 ${active ? (isDark ? 'border-teal-400 bg-teal-500/10' : 'border-teal-500 bg-teal-50') : `${card} opacity-60`}`}
              >
                <p className={`text-xs font-bold ${active ? (isDark ? 'text-teal-200' : 'text-teal-800') : ''}`}>
                  Escenario {option}{active ? ' · el tuyo' : ''}
                </p>
                <p className={`mb-1.5 text-[11px] leading-snug ${muted}`}>{SCENARIO_SUMMARIES[option]}</p>
                {SCENARIO_ROUTES[option].map(code => (
                  <div key={code} className={`mb-1 rounded border px-1.5 py-0.5 text-[11px] ${isDark ? 'border-slate-700' : 'border-slate-200 bg-white'}`}>
                    <span className="font-bold">{code}</span> {INFRA_COURSE_NAMES[code]}
                  </div>
                ))}
              </div>
            )
          })}
        </div>

        <div className={`mt-3 rounded-lg border p-2.5 text-xs ${boxOpen ? (isDark ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100' : 'border-emerald-300 bg-emerald-50 text-emerald-900') : card}`}>
          <p className="font-bold">Caja de ISIS-3302 Modelado, Simulación y Optimización</p>
          {boxOpen ? (
            <p className="mt-0.5">Como no has visto ISIS-1404, ISIS-1304 ni ISIS-3302, también puedes cumplirla con: {BOX_3302_ALTERNATIVES.map(alt => `${alt.code} ${alt.name}`).join(' · ')}.</p>
          ) : (
            <p className={`mt-0.5 ${muted}`}>Solo se cumple con ISIS-3302: ya viste ISIS-1404, ISIS-1304 o ISIS-3302.</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onConfirm(answers)}
          className="mt-4 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Ver mi pensum
        </button>
      </div>
    </div>
  )
}
