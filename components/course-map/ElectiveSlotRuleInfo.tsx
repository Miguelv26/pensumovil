'use client'

import { describeAcceptedCourses, getElectiveSlotRule } from '@/lib/electiveSlotRules'
import type { Course } from '@/lib/types'

type Props = {
  course: Course
  faculty?: string
  career?: string
  theme: 'dark' | 'light'
  className?: string
}

/**
 * Que cursos sirven en una casilla de electiva (o de libre eleccion) del pensum. Informativo: ver
 * lib/electiveSlotRules.ts.
 */
export function ElectiveSlotRuleInfo({ course, faculty, career, theme, className = '' }: Readonly<Props>) {
  const rule = getElectiveSlotRule(faculty, career, course)
  if (!rule) return null
  const isDark = theme === 'dark'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const isPool = rule.casillas.length > 1

  return (
    <div className={`${className} rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
      <p className={`mb-1 text-[11px] font-semibold uppercase tracking-wide ${muted}`}>Qué cursos sirven aquí</p>
      <p className="text-xs leading-snug">
        {describeAcceptedCourses(rule)}
        {rule.porConfirmar && (
          <span
            className={`ml-1 rounded px-1 py-0.5 text-[10px] font-semibold ${isDark ? 'bg-amber-900/40 text-amber-200' : 'bg-amber-100 text-amber-800'}`}
            title="Regla deducida de la descripción del plan: confírmala con tu departamento."
          >
            por confirmar
          </span>
        )}
      </p>
      {rule.nota && <p className={`mt-1 text-[11px] leading-snug ${muted}`}>{rule.nota}</p>}
      {isPool && (
        <p className={`mt-1 text-[11px] leading-snug ${muted}`}>
          Bolsa de {rule.creditos} créditos entre {rule.casillas.join(', ')}.
        </p>
      )}
    </div>
  )
}
