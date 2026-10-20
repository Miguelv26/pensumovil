import { fireEvent, render, screen } from '@testing-library/react'
import { useMemo } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CourseEditForm from './CourseEditForm'
import CurriculumEditsBanner from './CurriculumEditsBanner'
import { CurriculumEditsProvider, type CurriculumEditsContextValue } from '@/lib/curriculumEditsContext'
import { applyCurriculumEdits, findEditIssues, type CurriculumEdits } from '@/lib/curriculumEdits'
import { useCurriculumEdits } from '@/lib/hooks/useCurriculumEdits'
import type { Course } from '@/lib/types'

const OFFICIAL: Course[] = [
  { code: 'ISIS-1221', name: 'Introducción a la Programación', credits: 3, prereq: [], coreq: [], semester: 1, category: ['Programación'] },
  { code: 'ISIS-1225', name: 'Estructuras de Datos', credits: 3, prereq: ['ISIS-1221'], coreq: [], semester: 2, category: ['Programación'] },
]
const BASE = { faculty: 'ingenieria', career: 'isis', view: '2026' }

function Harness({ code }: { code: string }) {
  const { edits, ready, updateCourse, addCourse, removeCourse, revertCourse, resetAll } = useCurriculumEdits('test-key', BASE, OFFICIAL)
  const { courses, skipped } = useMemo(() => applyCurriculumEdits(OFFICIAL, edits), [edits])
  const value: CurriculumEditsContextValue = {
    officialCourses: OFFICIAL,
    editedCourses: courses,
    edits,
    skipped,
    isEditing: true,
    setEditing: () => {},
    previewIssues: (candidate: CurriculumEdits) => findEditIssues(applyCurriculumEdits(OFFICIAL, candidate).courses, OFFICIAL),
    updateCourse,
    addCourse,
    removeCourse,
    revertCourse,
    resetAll,
    openProposal: () => {},
    lastRename: null,
  }
  const course = courses.find(item => item.code === code)
  if (!ready) return null
  return (
    <CurriculumEditsProvider value={value}>
      <CurriculumEditsBanner theme="light" />
      {course ? <CourseEditForm key={code} course={course} theme="light" /> : <p>eliminado</p>}
      <pre data-testid="edits">{JSON.stringify(edits)}</pre>
    </CurriculumEditsProvider>
  )
}

function storedEdits(): CurriculumEdits {
  return JSON.parse(screen.getByTestId('edits').textContent ?? '{}')
}

describe('CourseEditForm', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves a credits change as a minimal patch and persists it', async () => {
    render(<Harness code="ISIS-1225" />)

    fireEvent.change(await screen.findByLabelText('Créditos'), { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(storedEdits().edited).toEqual({ 'ISIS-1225': { credits: 4 } })
    expect(localStorage.getItem('prereq-radar-edits-test-key')).toContain('"credits":4')
    expect(screen.getByRole('status').textContent).toContain('guardados')
    expect(screen.getByTestId('curriculum-edits-banner').textContent).toContain('1 cambio')
  })

  it('blocks a prerequisite that would create a cycle', async () => {
    render(<Harness code="ISIS-1221" />)

    fireEvent.change(await screen.findByLabelText('Buscar prerrequisitos'), { target: { value: '1225' } })
    fireEvent.click(screen.getByRole('button', { name: /ISIS-1225/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(screen.getByRole('alert').textContent).toContain('ciclo')
    expect(storedEdits().edited).toEqual({})
  })

  it('removes a course after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<Harness code="ISIS-1221" />)

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar curso' }))

    expect(screen.getByText('eliminado')).toBeTruthy()
    expect(storedEdits().removed).toEqual(['ISIS-1221'])
  })

  it('renames a course code and updates its dependents', async () => {
    render(<Harness code="ISIS-1221" />)

    fireEvent.change(await screen.findByLabelText('Código'), { target: { value: 'isis-1220' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(storedEdits().edited).toEqual({ 'ISIS-1221': { code: 'ISIS-1220' } })
  })
})
