'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Course } from '@/lib/types'

export default function CourseSearch({ courses }: { courses: Course[] }) {
  const [search, setSearch] = useState('')

  const results = useMemo(() => {
    if (!search.trim()) return []
    const q = search.toLowerCase()
    return courses.filter(
      c => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    )
  }, [courses, search])

  return (
    <div className="space-y-4">
      <input
        type="text"
        placeholder="Busca por código (ej: ISIS1105) o nombre..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {results.length > 0 && (
        <ul className="space-y-2">
          {results.map(course => (
            <li key={course.code}>
              <Link
                href={`/course/${course.code}`}
                className="block p-3 bg-gray-50 hover:bg-blue-50 rounded-lg border border-gray-200 hover:border-blue-400 transition"
              >
                <div className="font-semibold text-blue-600">{course.code}</div>
                <div className="text-gray-700">{course.name}</div>
                <div className="text-sm text-gray-500">{course.credits} créditos</div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {search.trim() && results.length === 0 && (
        <p className="text-gray-500">No se encontraron cursos.</p>
      )}
    </div>
  )
}
