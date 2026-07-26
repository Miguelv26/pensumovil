import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import OptionalCourseModal from './OptionalCourseModal'
import { ThemeProvider } from '@/lib/themeContext'
import type { Course } from '@/lib/types'

function buildCourse(code: string, metadata?: Partial<Course>): Course {
  return {
    code,
    name: code,
    credits: 3,
    prereq: [],
    coreq: [],
    category: [],
    ...metadata,
  }
}

function isDisabled(element: Element): boolean {
  return (element as HTMLInputElement | HTMLButtonElement).disabled
}

const additionalCourse = buildCourse('ADD-1', { optionalGroup: 'additional-courses' })
const regularOptionalCourse = buildCourse('WEB-1', { optionalGroup: 'web-empresarial' })

const availableCientificas = [buildCourse('ELEC-CIEN-1'), buildCourse('ELEC-CIEN-2')]
const availableCLEs = [buildCourse('CLE-1', { credits: 1 }), buildCourse('CLE-2', { credits: 1 })]
const availableElectivas = [buildCourse('ELEC-PROF-1'), buildCourse('ELEC-PROF-2')]

function renderModal(overrides: Partial<Parameters<typeof OptionalCourseModal>[0]> = {}) {
  const onChoice = vi.fn()
  const onClose = vi.fn()

  render(
    <ThemeProvider>
      <OptionalCourseModal
        course={additionalCourse}
        otherCourse={null}
        availableCLEs={availableCLEs}
        availableElectivas={availableElectivas}
        availableCientificas={availableCientificas}
        completedCourses={new Set()}
        onChoice={onChoice}
        onClose={onClose}
        {...overrides}
      />
    </ThemeProvider>
  )

  return { onChoice, onClose }
}

describe('OptionalCourseModal — additional-courses group', () => {
  it('offers Electiva Científica and CLE, not Electiva Profesional', () => {
    renderModal()

    expect(screen.getByRole('radio', { name: /Electiva Científica/ })).toBeTruthy()
    expect(screen.getByRole('radio', { name: /Curso de Libre Elección/ })).toBeTruthy()
    expect(screen.queryByRole('radio', { name: /Electiva Profesional/ })).toBeNull()
  })

  it('auto-selects the first científica option and confirms as "cle" with that replacement code', () => {
    // El comentario del propio componente aclara que los cursos adicionales homologan como
    // 'cle' aunque la opción elegida en pantalla sea "Electiva Científica" — es el
    // comportamiento real, no un descuido, y por eso vale la pena fijarlo con un test.
    const { onChoice, onClose } = renderModal()

    fireEvent.click(screen.getByRole('radio', { name: /Electiva Científica/ }))

    const confirmButton = screen.getByRole('button', { name: 'Confirmar' })
    expect(isDisabled(confirmButton)).toBe(false)

    fireEvent.click(confirmButton)

    expect(onChoice).toHaveBeenCalledWith('ADD-1', 'cle', 'ELEC-CIEN-1')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('lets the user pick a different científica replacement than the auto-selected first one', () => {
    const { onChoice } = renderModal()

    fireEvent.click(screen.getByRole('radio', { name: /Electiva Científica/ }))
    fireEvent.click(screen.getByRole('radio', { name: /ELEC-CIEN-2/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(onChoice).toHaveBeenCalledWith('ADD-1', 'cle', 'ELEC-CIEN-2')
  })

  it('disables an already-completed replacement option', () => {
    renderModal({ completedCourses: new Set(['ELEC-CIEN-2']) })

    fireEvent.click(screen.getByRole('radio', { name: /Electiva Científica/ }))

    expect(isDisabled(screen.getByRole('radio', { name: /ELEC-CIEN-2/ }))).toBe(true)
  })

  it('confirms CLE choice as "cle" with the CLE replacement code', () => {
    const { onChoice } = renderModal()

    fireEvent.click(screen.getByRole('radio', { name: /Curso de Libre Elección/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(onChoice).toHaveBeenCalledWith('ADD-1', 'cle', 'CLE-1')
  })
})

describe('OptionalCourseModal — regular optional group', () => {
  it('offers Electiva Profesional and CLE, not Electiva Científica', () => {
    renderModal({ course: regularOptionalCourse })

    expect(screen.getByRole('radio', { name: /Electiva Profesional/ })).toBeTruthy()
    expect(screen.getByRole('radio', { name: /Curso de Libre Elección/ })).toBeTruthy()
    expect(screen.queryByRole('radio', { name: /Electiva Científica/ })).toBeNull()
  })

  it('confirms Electiva Profesional choice as "electiva-prof" with the chosen replacement', () => {
    const { onChoice } = renderModal({ course: regularOptionalCourse })

    fireEvent.click(screen.getByRole('radio', { name: /Electiva Profesional/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(onChoice).toHaveBeenCalledWith('WEB-1', 'electiva-prof', 'ELEC-PROF-1')
  })

  it('keeps confirm disabled with no selection, and disables an already-completed electiva-prof replacement', () => {
    renderModal({ course: regularOptionalCourse, completedCourses: new Set(['ELEC-PROF-1']) })

    expect(isDisabled(screen.getByRole('button', { name: 'Confirmar' }))).toBe(true)

    fireEvent.click(screen.getByRole('radio', { name: /Electiva Profesional/ }))
    expect(isDisabled(screen.getByRole('radio', { name: /ELEC-PROF-1/ }))).toBe(true)
  })
})

describe('OptionalCourseModal — shared behavior', () => {
  it('calls onClose without onChoice when cancel is clicked', () => {
    const { onChoice, onClose } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onChoice).not.toHaveBeenCalled()
  })

  it('shows the second course when otherCourse is provided (paired professional electives)', () => {
    const otherCourse = buildCourse('WEB-2', { name: 'Curso Web 2' })
    renderModal({ course: regularOptionalCourse, otherCourse })

    expect(screen.getByText('Curso Web 2')).toBeTruthy()
  })
})
