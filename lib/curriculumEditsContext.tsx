'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { resolveOriginalCode, type CurriculumEdits, type CurriculumEditIssue, type EditableCourseFields } from '@/lib/curriculumEdits'
import type { Course } from '@/lib/types'

export type CurriculumEditsContextValue = {
  officialCourses: Course[]
  editedCourses: Course[]
  edits: CurriculumEdits
  skipped: string[]
  isEditing: boolean
  setEditing: (value: boolean) => void
  // Problemas que tendria el pensum si se aplicara `candidate` (no guarda nada).
  previewIssues: (candidate: CurriculumEdits) => CurriculumEditIssue[]
  updateCourse: (code: string, patch: Partial<EditableCourseFields>) => void
  addCourse: (course: Course) => void
  removeCourse: (code: string) => void
  revertCourse: (code: string) => void
  resetAll: () => void
  // Abre el modal de "proponer a todos" (lo monta CourseMapContainer).
  openProposal: () => void
  // Ultimo cambio de codigo (renombrar o restaurar), para que CourseMap mantenga seleccionado el
  // curso y migre su estado de completado al codigo nuevo. `id` cambia en cada evento.
  lastRename: { from: string; to: string; id: number } | null
}

const CurriculumEditsContext = createContext<CurriculumEditsContextValue | null>(null)

export function CurriculumEditsProvider({ value, children }: { value: CurriculumEditsContextValue; children: ReactNode }) {
  return <CurriculumEditsContext.Provider value={value}>{children}</CurriculumEditsContext.Provider>
}

/** Devuelve null fuera del provider (ej. tests que montan CourseMap directamente). */
export function useCurriculumEditsContext(): CurriculumEditsContextValue | null {
  return useContext(CurriculumEditsContext)
}

/** Marca de edicion de un curso para mostrar una insignia en su tarjeta. */
export function useCourseEditMark(code: string): 'edited' | 'added' | null {
  const context = useContext(CurriculumEditsContext)
  if (!context) return null
  if (context.edits.added.some(course => course.code === code)) return 'added'
  if (context.edits.edited[resolveOriginalCode(context.edits, code)]) return 'edited'
  return null
}

export function CourseEditMarkBadge({ mark, className = '' }: { mark: 'edited' | 'added' | null; className?: string }) {
  if (!mark) return null
  return (
    <span
      className={`rounded bg-amber-500 px-1 py-0.5 text-[9px] font-bold leading-none text-slate-950 shadow-sm ${className}`}
      title={mark === 'added' ? 'Curso agregado por ti' : 'Editado por ti (difiere del pensum oficial)'}
    >
      {mark === 'added' ? 'NUEVO' : '✎'}
    </span>
  )
}
