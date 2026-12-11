import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import PlanPrintView from './PlanPrintView'
import type { Course } from '@/lib/types'

const COURSE_NO_PREREQ: Course = {
  code: 'A',
  name: 'Curso Base',
  credits: 3,
  prereq: [],
  coreq: [],
  category: ['Test'],
  semester: 1,
}

const COURSE_WITH_PREREQ: Course = {
  code: 'B',
  name: 'Curso Dependiente',
  credits: 4,
  prereq: ['A', 'C'],
  coreq: [],
  category: ['Test'],
  semester: 2,
}

describe('PlanPrintView', () => {
  it('renders semesters with their labels, total credits, and course rows', () => {
    render(
      <PlanPrintView
        semesterOrder={[1, 2]}
        displayLabelBySemester={new Map([[1, 'Semestre 1'], [2, 'Semestre 2']])}
        laidOutCoursesBySemester={{ 1: [COURSE_NO_PREREQ], 2: [COURSE_WITH_PREREQ] }}
        semesterTotalCredits={new Map([[1, 3], [2, 4]])}
      />
    )

    expect(screen.getByText('Semestre 1').closest('h2')!.textContent).toContain('3 créditos')
    expect(screen.getByText('Semestre 2').closest('h2')!.textContent).toContain('4 créditos')
    expect(screen.getByText('Curso Base')).toBeTruthy()
    expect(screen.getByText('Curso Dependiente')).toBeTruthy()
  })

  it('shows "Ninguno" when a course has no prerequisites, and the joined list when it does', () => {
    render(
      <PlanPrintView
        semesterOrder={[1, 2]}
        displayLabelBySemester={new Map([[1, 'Semestre 1'], [2, 'Semestre 2']])}
        laidOutCoursesBySemester={{ 1: [COURSE_NO_PREREQ], 2: [COURSE_WITH_PREREQ] }}
        semesterTotalCredits={new Map([[1, 3], [2, 4]])}
      />
    )

    const baseRow = screen.getByText('Curso Base').closest('tr')
    const dependentRow = screen.getByText('Curso Dependiente').closest('tr')

    expect(within(baseRow as HTMLElement).getByText('Ninguno')).toBeTruthy()
    expect(within(dependentRow as HTMLElement).getByText('A, C')).toBeTruthy()
  })

  it('marks the checkbox with a check for completed courses, and leaves it empty otherwise', () => {
    render(
      <PlanPrintView
        semesterOrder={[1, 2]}
        displayLabelBySemester={new Map([[1, 'Semestre 1'], [2, 'Semestre 2']])}
        laidOutCoursesBySemester={{ 1: [COURSE_NO_PREREQ], 2: [COURSE_WITH_PREREQ] }}
        semesterTotalCredits={new Map([[1, 3], [2, 4]])}
        completedCourses={new Set(['A'])}
      />
    )

    const baseRow = screen.getByText('Curso Base').closest('tr')
    const dependentRow = screen.getByText('Curso Dependiente').closest('tr')

    expect(within(baseRow as HTMLElement).getByText('✓')).toBeTruthy()
    expect(within(dependentRow as HTMLElement).queryByText('✓')).toBeNull()
  })

  it('does not render a section for a semester with no laid-out courses', () => {
    render(
      <PlanPrintView
        semesterOrder={[1, 2]}
        displayLabelBySemester={new Map([[1, 'Semestre 1'], [2, 'Semestre 2']])}
        laidOutCoursesBySemester={{ 1: [COURSE_NO_PREREQ] }}
        semesterTotalCredits={new Map([[1, 3]])}
      />
    )

    expect(screen.queryByText(/Semestre 2/)).toBeNull()
  })

  it('shows careerLabel and viewLabel in the header when provided, and falls back to "Pensum" otherwise', () => {
    const { rerender } = render(
      <PlanPrintView
        careerLabel="ISIS"
        viewLabel="2025"
        semesterOrder={[]}
        displayLabelBySemester={new Map()}
        laidOutCoursesBySemester={{}}
        semesterTotalCredits={new Map()}
      />
    )

    expect(screen.getByText('ISIS')).toBeTruthy()
    expect(screen.getByText('2025')).toBeTruthy()

    rerender(
      <PlanPrintView
        semesterOrder={[]}
        displayLabelBySemester={new Map()}
        laidOutCoursesBySemester={{}}
        semesterTotalCredits={new Map()}
      />
    )

    expect(screen.getByText('Pensum')).toBeTruthy()
  })
})
