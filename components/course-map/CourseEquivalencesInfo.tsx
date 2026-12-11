'use client'

import { getNewerCodes, getPreviousCodes, type CourseEquivalence } from '@/lib/courseEquivalences'
import type { Course } from '@/lib/types'

type Props = {
  course: Course
  theme: 'dark' | 'light'
  className?: string
}

function joinCodes(codes: string[], mode: CourseEquivalence['modo']): string {
  if (codes.length <= 1) return codes.join('')
  const last = codes[codes.length - 1]
  return `${codes.slice(0, -1).join(', ')} ${mode === 'todos' ? 'y' : 'o'} ${last}`
}

/**
 * Codigos anteriores (o el codigo nuevo) del curso segun las equivalencias de la reforma 2026-20,
 * para quien lo vio con otro codigo. Ver lib/courseEquivalences.ts.
 */
export function CourseEquivalencesInfo({ course, theme, className = '' }: Readonly<Props>) {
  const previous = getPreviousCodes(course.code)
  const newer = getNewerCodes(course.code)
  if (previous.length === 0 && newer.length === 0) return null
  const isDark = theme === 'dark'
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'

  const lines = [
    ...previous.map(rule => ({
      key: `prev-${rule.viejos.join('+')}`,
      text: rule.modo === 'todos'
        ? `Si viste ${joinCodes(rule.viejos, 'todos')}, juntos cuentan como este curso.`
        : `Si viste ${joinCodes(rule.viejos, 'cualquiera')}, cuenta como este curso.`,
      rule,
    })),
    ...newer.map(rule => ({
      key: `new-${rule.nuevo}`,
      text: rule.modo === 'todos'
        ? `Junto con ${joinCodes(rule.viejos.filter(code => code !== course.code), 'todos')}, ahora equivale a ${rule.nuevo}.`
        : `Ahora este curso es ${rule.nuevo}.`,
      rule,
    })),
  ]

  return (
    <div className={`${className} rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
      <p className={`mb-1 text-[11px] font-semibold uppercase tracking-wide ${muted}`}>Equivalencias de la reforma 2026-20</p>
      <ul className="space-y-1 text-xs leading-snug">
        {lines.map(line => (
          <li key={line.key}>
            {line.text}
            {line.rule.porConfirmar && (
              <span
                className={`ml-1 rounded px-1 py-0.5 text-[10px] font-semibold ${isDark ? 'bg-amber-900/40 text-amber-200' : 'bg-amber-100 text-amber-800'}`}
                title="Equivalencia por nombre y tema: confírmala con la coordinación de tu programa."
              >
                por confirmar
              </span>
            )}
            {line.rule.nota && <span className={`block text-[11px] ${muted}`}>{line.rule.nota}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
