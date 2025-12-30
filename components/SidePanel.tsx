'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Course, Indexes } from '@/lib/types'

export default function SidePanel({
  course,
  indexes,
}: {
  course: Course
  indexes: Indexes
}) {
  const { courseMap, dependentsMap } = indexes

  const prereqCourses = useMemo(
    () => course.prereq
      .map(code => courseMap.get(code))
      .filter((c): c is Course => !!c),
    [course.prereq, courseMap]
  )

  const dependentCourses = useMemo(
    () => (dependentsMap.get(course.code) ?? [])
      .map(code => courseMap.get(code))
      .filter((c): c is Course => !!c),
    [course.code, dependentsMap, courseMap]
  )

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 space-y-6">
      {/* Course Details */}
      <div className="border-b pb-4">
        <h2 className="text-xl font-bold text-gray-900">{course.code}</h2>
        <p className="text-gray-700 mt-1">{course.name}</p>
        <p className="text-sm text-gray-600 mt-2">
          <strong>Créditos:</strong> {course.credits}
        </p>
        {course.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {course.tags.map(tag => (
              <span
                key={tag}
                className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Prerequisites */}
      <div className="border-b pb-4">
        <h3 className="font-semibold text-gray-900 mb-3">Prerrequisitos Directos</h3>
        {prereqCourses.length > 0 ? (
          <ul className="space-y-2">
            {prereqCourses.map(c => (
              <li key={c.code}>
                <Link
                  href={`/course/${c.code}`}
                  className="text-blue-600 hover:underline block"
                >
                  {c.code} - {c.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-600 text-sm">Sin prerrequisitos</p>
        )}
      </div>

      {/* Dependents */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Cursos Dependientes</h3>
        {dependentCourses.length > 0 ? (
          <ul className="space-y-2">
            {dependentCourses.map(c => (
              <li key={c.code}>
                <Link
                  href={`/course/${c.code}`}
                  className="text-blue-600 hover:underline block"
                >
                  {c.code} - {c.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-600 text-sm">Sin cursos dependientes</p>
        )}
      </div>
    </div>
  )
}

