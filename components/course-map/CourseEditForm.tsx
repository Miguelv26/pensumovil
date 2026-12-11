'use client'

import { useState } from 'react'
import CourseRefPicker from '@/components/course-map/CourseRefPicker'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import {
  MAX_COURSE_CREDITS,
  MAX_COURSE_SEMESTER,
  resolveOriginalCode,
  withCourseUpdate,
  type CurriculumEditIssue,
  type EditableCourseFields,
} from '@/lib/curriculumEdits'
import type { Course } from '@/lib/types'

type CourseEditFormProps = {
  course: Course
  theme: 'dark' | 'light'
}

type Draft = {
  code: string
  name: string
  credits: string
  semester: string
  description: string
  category: string
  prereq: string[]
  coreq: string[]
}

function toDraft(course: Course): Draft {
  const category = course.category === undefined ? [] : Array.isArray(course.category) ? course.category : [course.category]
  return {
    code: course.code,
    name: course.name,
    credits: String(course.credits),
    semester: course.semester === null || course.semester === undefined ? '' : String(course.semester),
    description: course.description ?? '',
    category: category.join(', '),
    prereq: course.prereq,
    coreq: course.coreq,
  }
}

function fromDraft(draft: Draft): Partial<EditableCourseFields> {
  return {
    code: draft.code.trim().toUpperCase(),
    name: draft.name.trim(),
    credits: draft.credits.trim() === '' ? Number.NaN : Number(draft.credits),
    semester: draft.semester.trim() === '' ? null : Number(draft.semester),
    description: draft.description,
    category: draft.category.split(',').map(item => item.trim()).filter(Boolean),
    prereq: draft.prereq,
    coreq: draft.coreq,
  }
}

/**
 * Formulario de edicion personal de un curso (modo "Editar pensum"). Montarlo con
 * `key={course.code}` para que el borrador se reinicie al cambiar de curso.
 */
export default function CourseEditForm({ course, theme }: CourseEditFormProps) {
  const context = useCurriculumEditsContext()
  const [draft, setDraft] = useState<Draft>(() => toDraft(course))
  const [issues, setIssues] = useState<CurriculumEditIssue[]>([])
  const [saved, setSaved] = useState(false)

  if (!context) return null
  const { edits, officialCourses, editedCourses, previewIssues, updateCourse, revertCourse, removeCourse } = context

  const originalCode = resolveOriginalCode(edits, course.code)
  const isAdded = edits.added.some(added => added.code === course.code)
  const isEdited = Boolean(edits.edited[originalCode])
  const isDark = theme === 'dark'

  const update = <K extends keyof Draft>(field: K, value: Draft[K]) => {
    setDraft(current => ({ ...current, [field]: value }))
    setSaved(false)
  }

  const handleSave = () => {
    const patch = fromDraft(draft)
    const found = previewIssues(withCourseUpdate(edits, officialCourses, course.code, patch))
    setIssues(found)
    if (found.length > 0) return
    updateCourse(course.code, patch)
    setSaved(true)
  }

  const handleRevert = () => {
    revertCourse(course.code)
    const official = officialCourses.find(item => item.code === originalCode)
    if (official) setDraft(toDraft(official))
    setIssues([])
    setSaved(false)
  }

  const handleRemove = () => {
    if (!window.confirm(`¿Eliminar ${course.code} de tu versión del pensum? Puedes restaurarlo con "Volver al oficial".`)) return
    removeCourse(course.code)
  }

  const inputClass = `w-full rounded-md border px-2 py-1.5 text-sm ${
    isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-300 bg-white text-slate-900'
  }`
  const labelClass = `mb-1 block text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`

  return (
    <form
      data-testid="course-edit-form"
      className={`space-y-3 rounded-xl border p-3 ${isDark ? 'border-amber-500/40 bg-amber-500/5' : 'border-amber-300 bg-amber-50/60'}`}
      onSubmit={(event) => { event.preventDefault(); handleSave() }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs font-bold uppercase tracking-wide ${isDark ? 'text-amber-200' : 'text-amber-800'}`}>
          Editar {course.code}
        </p>
        {(isEdited || isAdded) && (
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isDark ? 'bg-amber-500/20 text-amber-200' : 'bg-amber-200 text-amber-900'}`}>
            {isAdded ? 'Curso nuevo' : 'Editado'}
          </span>
        )}
      </div>

      <label className="block">
        <span className={labelClass}>Código</span>
        <input className={inputClass} value={draft.code} onChange={(event) => update('code', event.target.value)} />
        {!isAdded && originalCode !== draft.code.trim().toUpperCase() && (
          <span className={`mt-1 block text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Código oficial: {originalCode}. Los cursos que lo tienen como requisito se actualizan solos.
          </span>
        )}
      </label>

      <label className="block">
        <span className={labelClass}>Nombre</span>
        <input className={inputClass} value={draft.name} onChange={(event) => update('name', event.target.value)} />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelClass}>Créditos</span>
          <input
            className={inputClass}
            type="number"
            min={0}
            max={MAX_COURSE_CREDITS}
            value={draft.credits}
            onChange={(event) => update('credits', event.target.value)}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Semestre sugerido</span>
          <input
            className={inputClass}
            type="number"
            min={1}
            max={MAX_COURSE_SEMESTER}
            placeholder="Fuera del plan"
            value={draft.semester}
            onChange={(event) => update('semester', event.target.value)}
          />
        </label>
      </div>

      <CourseRefPicker
        label="Prerrequisitos"
        value={draft.prereq}
        courses={editedCourses}
        excludeCode={course.code}
        onChange={(codes) => update('prereq', codes)}
        theme={theme}
      />
      <CourseRefPicker
        label="Correquisitos"
        value={draft.coreq}
        courses={editedCourses}
        excludeCode={course.code}
        onChange={(codes) => update('coreq', codes)}
        theme={theme}
      />

      <label className="block">
        <span className={labelClass}>Área (separa varias con comas)</span>
        <input className={inputClass} value={draft.category} onChange={(event) => update('category', event.target.value)} />
      </label>

      <label className="block">
        <span className={labelClass}>Descripción</span>
        <textarea className={inputClass} rows={3} value={draft.description} onChange={(event) => update('description', event.target.value)} />
      </label>

      {issues.length > 0 && (
        <ul role="alert" className={`space-y-1 rounded-md p-2 text-xs ${isDark ? 'bg-rose-950/40 text-rose-200' : 'bg-rose-50 text-rose-700'}`}>
          {issues.map(issue => <li key={issue.message}>{issue.message}</li>)}
        </ul>
      )}
      {saved && issues.length === 0 && (
        <p role="status" className={`text-xs ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>Cambios guardados en tu versión.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-amber-400">
          Guardar cambios
        </button>
        {isEdited && (
          <button
            type="button"
            onClick={handleRevert}
            className={`rounded-lg px-3 py-1.5 text-sm ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-white text-slate-700 ring-1 ring-slate-300'}`}
          >
            Restaurar oficial
          </button>
        )}
        <button type="button" onClick={handleRemove} className="danger-soft rounded-lg px-3 py-1.5 text-sm font-semibold">
          Eliminar curso
        </button>
      </div>

      <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        Estos cambios solo los ves tú. Si el pensum oficial está mal, usa “Proponer a todos” en el aviso de arriba.
      </p>
    </form>
  )
}
