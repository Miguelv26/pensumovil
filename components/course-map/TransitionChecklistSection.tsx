'use client'

import type { TransitionEvaluation } from '@/lib/generalEducationTransition'

export type TransitionChecklistData = {
  evaluation: TransitionEvaluation
  steps: string[]
  onToggleHad100: (value: boolean) => void
  onOpenCase: () => void
}

/** Seccion "Transicion 2026-20" de la lista de requisitos de grado (solo pensums antiguos). */
export default function TransitionChecklistSection({ data, theme }: { data: TransitionChecklistData; theme: 'dark' | 'light' }) {
  const { evaluation, steps, onToggleHad100, onOpenCase } = data
  const isDark = theme === 'dark'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  return (
    <section
      data-testid="transition-checklist"
      aria-label="Transición 2026-20"
      className={`mt-1 rounded-lg border p-2 ${isDark ? 'border-indigo-500/30 bg-indigo-500/5' : 'border-indigo-200 bg-indigo-50/60'}`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className={`text-xs font-bold ${isDark ? 'text-indigo-200' : 'text-indigo-900'}`}>Transición 2026-20 (CBU y comunicación)</p>
        <span
          className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            evaluation.complete
              ? 'bg-emerald-500 text-white'
              : (isDark ? 'bg-indigo-500/30 text-indigo-100' : 'bg-indigo-600 text-white')
          }`}
        >
          {evaluation.complete ? 'Cumplida' : evaluation.caseNumber ? `Caso #${evaluation.caseNumber}` : 'CLE pendiente'}
        </span>
      </div>

      <ul className="space-y-1">
        {evaluation.rules.map(rule => (
          <li key={rule.key} className="flex items-start gap-1.5 text-[11px] leading-4">
            <span
              className={`mt-px flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded-full ${
                rule.met ? 'bg-emerald-500 text-white' : `border-2 ${isDark ? 'border-slate-600' : 'border-slate-300'}`
              }`}
              aria-hidden="true"
            >
              {rule.met && (
                <svg className="h-2 w-2" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>
                  <span className="sr-only">{rule.met ? 'cumplido' : 'pendiente'}: </span>
                  {rule.label}
                </span>
                {rule.required > 1 && (
                  <span className={`flex-shrink-0 tabular-nums ${rule.met ? (isDark ? 'text-emerald-300' : 'text-emerald-700') : muted}`}>
                    {Math.min(rule.completed, rule.required)}/{rule.required}
                  </span>
                )}
              </span>
              {!rule.met && rule.detail && <span className={`block ${muted}`}>{rule.detail}</span>}
            </span>
          </li>
        ))}
      </ul>

      {steps.length > 0 && (
        <div className="mt-2">
          <p className={`text-[11px] font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>Te falta:</p>
          <ul className={`list-disc space-y-0.5 pl-4 text-[11px] leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {steps.map(step => <li key={step}>{step}</li>)}
          </ul>
        </div>
      )}

      <label className={`mt-2 flex items-start gap-2 text-[11px] leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
        <input
          type="checkbox"
          className="mt-0.5"
          checked={evaluation.epsilon.applies}
          onChange={(event) => onToggleHad100(event.target.checked)}
        />
        <span>
          Tenía 100 o más créditos aprobados al iniciar 2026-20.{' '}
          <span className={muted}>
            {evaluation.epsilon.applies ? 'Debes cumplir tipo E y Épsilon.' : 'No te aplican tipo E ni Épsilon.'}
            {!evaluation.epsilon.answered && ' (Calculado con lo que tienes marcado; corrígelo si no coincide.)'}
          </span>
        </span>
      </label>

      <button
        type="button"
        onClick={onOpenCase}
        className={`mt-2 w-full rounded-md px-2 py-1.5 text-xs font-semibold transition ${
          isDark ? 'bg-indigo-500/20 text-indigo-100 hover:bg-indigo-500/30' : 'bg-white text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-50'
        }`}
      >
        ¿Cuál es mi caso? Ver la transición explicada
      </button>
    </section>
  )
}
