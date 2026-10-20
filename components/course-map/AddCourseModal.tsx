'use client'

import { useState } from 'react'
import CourseRefPicker from '@/components/course-map/CourseRefPicker'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import {
  MAX_COURSE_CREDITS,
  MAX_COURSE_SEMESTER,
  isValidCourseCode,
  withAddedCourse,
  type CurriculumEditIssue,
} from '@/lib/curriculumEdits'
import type { Course } from '@/lib/types'

type AddCourseModalProps = {
  theme: 'dark' | 'light'
  onClose: () => void
}

export default function AddCourseModal({ theme, onClose }: AddCourseModalProps) {
  const context = useCurriculumEditsContext()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [credits, setCredits] = useState('3')
  const [semester, setSemester] = useState('')
  const [prereq, setPrereq] = useState<string[]>([])
  const [coreq, setCoreq] = useState<string[]>([])
  const [issues, setIssues] = useState<CurriculumEditIssue[]>([])

  if (!context) return null
  const isDark = theme === 'dark'
  const normalizedCode = code.trim().toUpperCase()

  const handleSubmit = () => {
    if (!isValidCourseCode(normalizedCode)) {
      setIssues([{ code: normalizedCode, message: 'El código debe tener letras mayúsculas, números y guiones, por ejemplo ISIS-1234.' }])
      return
    }
    const course: Course = {
      code: normalizedCode,
      name: name.trim(),
      credits: credits.trim() === '' ? Number.NaN : Number(credits),
      semester: semester.trim() === '' ? null : Number(semester),
      prereq,
      coreq,
      category: [],
    }
    const found = context.previewIssues(withAddedCourse(context.edits, course))
    setIssues(found)
    if (found.length > 0) return
    context.addCourse(course)
    onClose()
  }

  const inputClass = `w-full rounded-md border px-2 py-1.5 text-sm ${
    isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-300 bg-white text-slate-900'
  }`
  const labelClass = `mb-1 block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Agregar curso"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => { event.preventDefault(); handleSubmit() }}
        className={`max-h-[90svh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-2xl border p-4 sm:rounded-2xl ${
          isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-bold">Agregar curso a tu versión</h2>
          <button type="button" onClick={onClose} className={`rounded-md px-2 py-1 text-xs font-semibold ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
            Cerrar
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelClass}>Código</span>
            <input className={inputClass} value={code} onChange={(event) => setCode(event.target.value)} placeholder="ISIS-1234" autoFocus />
          </label>
          <label className="block">
            <span className={labelClass}>Créditos</span>
            <input className={inputClass} type="number" min={0} max={MAX_COURSE_CREDITS} value={credits} onChange={(event) => setCredits(event.target.value)} />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>Nombre</span>
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
        </label>

        <label className="block">
          <span className={labelClass}>Semestre sugerido</span>
          <input
            className={inputClass}
            type="number"
            min={1}
            max={MAX_COURSE_SEMESTER}
            placeholder="Fuera del plan"
            value={semester}
            onChange={(event) => setSemester(event.target.value)}
          />
        </label>

        <CourseRefPicker label="Prerrequisitos" value={prereq} courses={context.editedCourses} onChange={setPrereq} theme={theme} />
        <CourseRefPicker label="Correquisitos" value={coreq} courses={context.editedCourses} onChange={setCoreq} theme={theme} />

        {issues.length > 0 && (
          <ul role="alert" className={`space-y-1 rounded-md p-2 text-xs ${isDark ? 'bg-rose-950/40 text-rose-200' : 'bg-rose-50 text-rose-700'}`}>
            {issues.map(issue => <li key={issue.message}>{issue.message}</li>)}
          </ul>
        )}

        <button type="submit" className="w-full rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400">
          Agregar curso
        </button>
      </form>
    </div>
  )
}
