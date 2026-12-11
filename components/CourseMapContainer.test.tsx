import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CourseMapContainer from './CourseMapContainer'
import { createCurriculumConfig } from '@/lib/curriculumConfig'
import { ThemeProvider } from '@/lib/themeContext'
import { getCompletedCourses, saveCompletedCourses } from '@/lib/storage'
import type { Course } from '@/lib/types'

const COURSES: Course[] = [
  { code: 'TEST-1000', name: 'Curso Base', credits: 3, prereq: [], coreq: [], category: ['Test'], semester: 1 },
  { code: 'TEST-2000', name: 'Curso Dependiente', credits: 3, prereq: ['TEST-1000'], coreq: [], category: ['Test'], semester: 2 },
]

function renderContainer(storageKey: string) {
  // Sin panel de areas: con areas configuradas, cursos de categoria 'Test' quedarian filtrados.
  const curriculumConfig = { ...createCurriculumConfig({ viewId: '2026', storageKey, ruleset: 'imec-2026' }), areas: undefined }
  return render(
    <ThemeProvider>
      <CourseMapContainer
        dataset={{ courses: COURSES }}
        storageKey={storageKey}
        curriculumConfig={curriculumConfig}
        editsBase={{ faculty: 'test', career: 'test', view: '2026' }}
      />
    </ThemeProvider>,
  )
}

// Integracion del modo "Editar pensum" con CourseMap (seleccion y progreso al renombrar).
// Monta el mapa completo y entra al modo edicion: con toda la suite corriendo a la vez puede pasar de 5 s.
describe('CourseMapContainer edit mode', { timeout: 20000 }, () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    // jsdom no trae ResizeObserver; lo usa el overlay de rutas de prerrequisitos.
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
  })

  async function renameCourse(code: string, newCode: string) {
    const interactive = within(await screen.findByTestId('course-map-interactive'))
    // "Editar mi pensum" vive en el menu ⋯ de la barra.
    const menuTrigger = interactive.getAllByRole('button', { name: 'Más opciones' }).find(button => button.getAttribute('aria-haspopup') === 'menu')!
    fireEvent.click(menuTrigger)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Editar mi pensum' }))

    const card = await waitFor(() => {
      const found = document.querySelector(`[data-testid="semester-columns-desktop"] [data-course-code="${code}"]`)
      expect(found).not.toBeNull()
      return found as HTMLElement
    })
    fireEvent.click(card)

    const form = within((await screen.findAllByTestId('course-edit-form'))[0])
    expect(form.getByText(`Editar ${code}`)).toBeTruthy()
    fireEvent.change(form.getByLabelText('Código'), { target: { value: newCode } })
    fireEvent.click(form.getByRole('button', { name: 'Guardar cambios' }))
  }

  it('moves the completed state to the new code', async () => {
    const storageKey = 'test-container-rename-completed'
    saveCompletedCourses(new Set(['TEST-1000']), storageKey)
    renderContainer(storageKey)

    await renameCourse('TEST-1000', 'TEST-1001')

    await waitFor(() => expect(getCompletedCourses(storageKey).has('TEST-1001')).toBe(true))
    expect(getCompletedCourses(storageKey).has('TEST-1000')).toBe(false)
  })

  it('keeps the renamed course selected instead of jumping to another one', async () => {
    const storageKey = 'test-container-rename-selection'
    saveCompletedCourses(new Set(['TEST-1000']), storageKey)
    renderContainer(storageKey)

    // TEST-1000 es el primer curso desbloqueado: si se perdiera la seleccion, el panel caeria ahi.
    await renameCourse('TEST-2000', 'TEST-2001')

    await waitFor(() => expect(screen.getAllByText('Editar TEST-2001').length).toBeGreaterThan(0))
    expect(screen.queryByText('Editar TEST-1000')).toBeNull()
  })

  it('moves selection and completed state back when restoring the official code', async () => {
    const storageKey = 'test-container-rename-revert'
    saveCompletedCourses(new Set(['TEST-1000', 'TEST-2000']), storageKey)
    renderContainer(storageKey)

    await renameCourse('TEST-2000', 'TEST-2001')
    await waitFor(() => expect(getCompletedCourses(storageKey).has('TEST-2001')).toBe(true))

    const form = within((await screen.findAllByTestId('course-edit-form'))[0])
    fireEvent.click(form.getByRole('button', { name: 'Restaurar oficial' }))

    await waitFor(() => expect(getCompletedCourses(storageKey).has('TEST-2000')).toBe(true))
    expect(getCompletedCourses(storageKey).has('TEST-2001')).toBe(false)
    expect(screen.getAllByText('Editar TEST-2000').length).toBeGreaterThan(0)
  })
})
