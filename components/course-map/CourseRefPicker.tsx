'use client'

import { useMemo, useState } from 'react'
import type { Course } from '@/lib/types'

type CourseRefPickerProps = {
  label: string
  value: string[]
  courses: Course[]
  excludeCode?: string
  onChange: (codes: string[]) => void
  theme: 'dark' | 'light'
}

/** Selector de prerrequisitos/correquisitos: chips de los elegidos + busqueda por codigo o nombre. */
export default function CourseRefPicker({ label, value, courses, excludeCode, onChange, theme }: CourseRefPickerProps) {
  const [query, setQuery] = useState('')
  const isDark = theme === 'dark'
  const nameByCode = useMemo(() => new Map(courses.map(course => [course.code, course.name])), [courses])

  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return []
    return courses
      .filter(course => course.code !== excludeCode && !value.includes(course.code))
      .filter(course => course.code.toLowerCase().includes(normalized) || course.name.toLowerCase().includes(normalized))
      .slice(0, 8)
  }, [courses, excludeCode, query, value])

  const chipClass = isDark ? 'bg-slate-800 text-slate-100' : 'bg-slate-100 text-slate-800'
  const inputClass = isDark
    ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500'
    : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'

  return (
    <div>
      <p className={`mb-1 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{label}</p>
      <div className="mb-1.5 flex flex-wrap gap-1.5">
        {value.length === 0 && <span className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Ninguno</span>}
        {value.map(code => (
          <span key={code} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${chipClass}`} title={nameByCode.get(code)}>
            {code}
            <button
              type="button"
              aria-label={`Quitar ${code}`}
              onClick={() => onChange(value.filter(item => item !== code))}
              className="opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar curso para agregar…"
        aria-label={`Buscar ${label.toLowerCase()}`}
        className={`w-full rounded-md border px-2 py-1.5 text-xs ${inputClass}`}
      />
      {matches.length > 0 && (
        <ul className={`mt-1 max-h-40 overflow-y-auto rounded-md border text-xs ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          {matches.map(course => (
            <li key={course.code}>
              <button
                type="button"
                onClick={() => { onChange([...value, course.code]); setQuery('') }}
                className={`w-full px-2 py-1.5 text-left ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              >
                <span className="font-semibold">{course.code}</span> · {course.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
