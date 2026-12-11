'use client'

import { Fragment, useMemo } from 'react'
import type { Course, CourseStatus, Indexes } from '@/lib/types'
import {
  createOfficialPrereqContext,
  describeOfficialExam,
  evaluateOfficialPrerequisite,
  getOfficialPrerequisite,
  type OfficialPrereqContext,
  type OfficialPrereqExpr,
} from '@/lib/officialPrerequisites'

type Props = {
  course: Course
  status: CourseStatus
  completedCourses: Set<string>
  indexes: Indexes
  theme: 'dark' | 'light'
  className?: string
}

function formatPeriod(period: number): string {
  const text = String(period)
  return text.length === 6 ? `${text.slice(0, 4)}-${text.slice(4)}` : text
}

/**
 * Regla oficial de prerrequisitos del curso (Registro), con lo que el estudiante ya cumple
 * marcado. Es informativa y complementa la lista de prerrequisitos del pensum: ver
 * lib/officialPrerequisites.ts.
 */
export function OfficialPrerequisiteRule({ course, status, completedCourses, indexes, theme, className = '' }: Readonly<Props>) {
  const official = getOfficialPrerequisite(course.code)
  const context = useMemo(
    () => createOfficialPrereqContext(indexes.courseMap, completedCourses),
    [indexes.courseMap, completedCourses]
  )
  if (!official) return null

  const isDark = theme === 'dark'
  const ownListMet = course.prereq.every(code => completedCourses.has(code))
  const unlockedByOfficialRule = status === 'unlocked' && course.prereq.length > 0 && !ownListMet

  return (
    <div className={`${className} rounded-lg border p-2 ${isDark ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
      <p className={`mb-1 text-[11px] font-semibold uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        Regla oficial de Registro ({formatPeriod(official.period)})
      </p>
      <div className="text-xs leading-7">
        <ExprView expr={official.expr} context={context} indexes={indexes} isDark={isDark} root />
      </div>
      {unlockedByOfficialRule && (
        <p className={`mt-1 text-[11px] font-semibold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>
          Disponible por una alternativa de la regla oficial.
        </p>
      )}
      <p className={`mt-1 text-[10px] leading-snug ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
        «al tiempo»: se puede ver en el mismo semestre. Los cursos punteados no están en este pensum.
        Verifica siempre en la oferta de cursos.
      </p>
    </div>
  )
}

function ExprView({
  expr,
  context,
  indexes,
  isDark,
  root = false,
}: {
  expr: OfficialPrereqExpr
  context: OfficialPrereqContext
  indexes: Indexes
  isDark: boolean
  root?: boolean
}) {
  if (expr.kind === 'course') {
    const course = indexes.courseMap.get(expr.code)
    const done = context.isCompleted(expr.code)
    const inPensum = Boolean(course)
    const className = done
      ? (isDark ? 'border-emerald-700 bg-emerald-900/40 text-emerald-200' : 'border-emerald-300 bg-emerald-100 text-emerald-800')
      : inPensum
        ? (isDark ? 'border-slate-600 bg-slate-800 text-slate-100' : 'border-slate-300 bg-white text-slate-800')
        : (isDark ? 'border-dashed border-slate-600 text-slate-400' : 'border-dashed border-slate-300 text-slate-500')
    return (
      <span
        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold ${className}`}
        title={course ? course.name : 'No está en este pensum'}
      >
        {done && <span aria-hidden="true">✓</span>}
        {expr.code}
        {expr.concurrent && <span className="font-normal opacity-80">al tiempo</span>}
      </span>
    )
  }

  if (expr.kind === 'exam') {
    const done = expr.requirement !== null && context.isRequirementMet(expr.requirement)
    return (
      <span
        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 ${
          done
            ? (isDark ? 'border-emerald-700 bg-emerald-900/40 text-emerald-200' : 'border-emerald-300 bg-emerald-100 text-emerald-800')
            : (isDark ? 'border-dashed border-slate-600 text-slate-300' : 'border-dashed border-slate-300 text-slate-600')
        }`}
      >
        {done && <span aria-hidden="true">✓</span>}
        {describeOfficialExam(expr.code, expr.requirement)}
      </span>
    )
  }

  const separator = expr.kind === 'all' ? 'y' : 'o'
  const groupMet = evaluateOfficialPrerequisite(expr, context)
  const content = expr.items.map((item, index) => (
    <Fragment key={index}>
      {index > 0 && (
        <span className={`mx-1 font-semibold ${separator === 'o' ? (isDark ? 'text-amber-300' : 'text-amber-700') : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
          {separator}
        </span>
      )}
      <ExprView expr={item} context={context} indexes={indexes} isDark={isDark} />
    </Fragment>
  ))

  if (root) return <>{content}</>
  return (
    <span className={`rounded px-0.5 ${groupMet ? (isDark ? 'bg-emerald-900/20' : 'bg-emerald-50') : ''}`}>
      <span className="opacity-60">(</span>
      {content}
      <span className="opacity-60">)</span>
    </span>
  )
}
