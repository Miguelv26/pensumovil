import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CourseMap from './CourseMap'
import { buildIndexes } from '@/lib/graph'
import { ThemeProvider } from '@/lib/themeContext'
import type { Course } from '@/lib/types'

const COURSES: Course[] = [
  {
    code: 'A',
    name: 'Curso Base',
    credits: 3,
    prereq: [],
    coreq: [],
    category: ['Test'],
    semester: 1,
  },
  {
    code: 'B',
    name: 'Curso Dependiente',
    credits: 3,
    prereq: ['A'],
    coreq: [],
    category: ['Test'],
    semester: 2,
  },
]

// Smoke test de CourseMap tras el refactor que extrajo CourseMapToolbar, CourseDetailPanel,
// SemesterColumnsGrid y ElectiveSelectorPanel: confirma que el componente sigue montando y
// renderizando cursos/semestres reales sin lanzar, dado que no tenia ningun test propio.
//
// Las queries se acotan a [data-testid="course-map-interactive"] porque PlanPrintView (la vista
// de exportar a PDF) renderiza el mismo texto de cursos/semestres en paralelo, oculto solo por
// CSS (`hidden print:block`), y jsdom no aplica esa visibilidad al hacer las queries de RTL.
describe('CourseMap smoke test', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('mounts and renders courses grouped by semester without crashing', async () => {
    render(
      <ThemeProvider>
        <CourseMap
          indexes={buildIndexes(COURSES)}
          storageKey="test-coursemap-smoke"
          courses={COURSES}
          helpPanelId={null}
        />
      </ThemeProvider>
    )

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).toBeNull()
    })

    const interactive = within(screen.getByTestId('course-map-interactive'))
    expect(interactive.getByText('Semestre 1')).toBeTruthy()
    expect(interactive.getByText('Semestre 2')).toBeTruthy()
    expect(interactive.getByText('Curso Base')).toBeTruthy()
    expect(interactive.getByText('Curso Dependiente')).toBeTruthy()
  })

  it('toggles a course as completed when its card is clicked', async () => {
    render(
      <ThemeProvider>
        <CourseMap
          indexes={buildIndexes(COURSES)}
          storageKey="test-coursemap-toggle"
          courses={COURSES}
          helpPanelId={null}
        />
      </ThemeProvider>
    )

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).toBeNull()
    })

    const interactive = within(screen.getByTestId('course-map-interactive'))
    const baseCourseCard = interactive.getByText('Curso Base').closest('.course-node')
    expect(baseCourseCard).not.toBeNull()

    fireEvent.click(baseCourseCard as HTMLElement)

    await waitFor(() => {
      const stored = localStorage.getItem('prereq-radar-completed-courses-test-coursemap-toggle')
      expect(stored).not.toBeNull()
      expect(JSON.parse(stored ?? '[]')).toContain('A')
    })
  })
})
