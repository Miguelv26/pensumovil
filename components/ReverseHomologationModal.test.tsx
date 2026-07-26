import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import ReverseHomologationModal from './ReverseHomologationModal'
import { ThemeProvider } from '@/lib/themeContext'
import type { Homologations } from '@/lib/homologations'
import type { ReverseHomologationBehaviorConfig } from '@/lib/types'

function isDisabled(element: Element): boolean {
  return (element as HTMLInputElement | HTMLButtonElement).disabled
}

const homologationsData: Homologations = {
  newToOld: { 'NEW-1': ['OLD-1', 'OLD-2'] },
  oldToNew: { 'OLD-1': ['NEW-1'], 'OLD-2': ['NEW-1'] },
  oldCourseNames: { 'OLD-1': 'Curso Antiguo 1' },
}

const reverseHomologationBehavior: ReverseHomologationBehaviorConfig = {
  wildcardRules: {
    'OLD-2': {
      promptLabel: '¿Cuál Electiva Profesional deseas usar?',
      options: [
        { code: 'EP-1', name: 'Electiva Profesional 1', credits: 3 },
        { code: 'EP-2', name: 'Electiva Profesional 2', credits: 3 },
      ],
    },
  },
}

function renderModal(overrides: Partial<Parameters<typeof ReverseHomologationModal>[0]> = {}) {
  const onConfirm = vi.fn()
  const onClose = vi.fn()

  render(
    <ThemeProvider>
      <ReverseHomologationModal
        newCourseCode="NEW-1"
        newCourseName="Curso Nuevo 1"
        onConfirm={onConfirm}
        onClose={onClose}
        completedCourses={new Set()}
        alreadyHomologated={new Set()}
        homologationsData={homologationsData}
        reverseHomologationBehavior={reverseHomologationBehavior}
        {...overrides}
      />
    </ThemeProvider>
  )

  return { onConfirm, onClose }
}

describe('ReverseHomologationModal', () => {
  it('lists old equivalents, using the registered name and falling back to the code', () => {
    renderModal()

    expect(screen.getByRole('radio', { name: /Curso Antiguo 1/ })).toBeTruthy()
    expect(screen.getByRole('radio', { name: /OLD-2/ })).toBeTruthy()
  })

  it('keeps confirm disabled until an old course is selected, then confirms with that code', () => {
    const { onConfirm } = renderModal()

    const confirmButton = screen.getByRole('button', { name: /Confirmar Homologación/ })
    expect(isDisabled(confirmButton)).toBe(true)

    fireEvent.click(screen.getByRole('radio', { name: /OLD-1/ }))
    expect(isDisabled(confirmButton)).toBe(false)

    fireEvent.click(confirmButton)
    expect(onConfirm).toHaveBeenCalledWith('OLD-1')
  })

  it('calls onClose when cancel is clicked or Escape is pressed', () => {
    const { onClose } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: /Cancelar/ }))
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('disables an old course already completed or already homologated, unless it has a wildcard rule', () => {
    renderModal({ completedCourses: new Set(['OLD-1']) })

    const old1Radio = screen.getByRole('radio', { name: /Curso Antiguo 1/ })
    expect(isDisabled(old1Radio)).toBe(true)
    expect(screen.getByText(/ya se vio o fue homologada/)).toBeTruthy()

    // OLD-2 tiene wildcardRule: aunque tambien estuviera completado, NO deberia deshabilitarse
    // (la logica del componente deja pasar cursos con regla comodin para elegir una opcion
    // especifica en su lugar).
  })

  it('does not disable a wildcard-linked old course even when marked as already homologated', () => {
    renderModal({ alreadyHomologated: new Set(['OLD-2']) })

    const old2Radio = screen.getByRole('radio', { name: /OLD-2/ })
    expect(isDisabled(old2Radio)).toBe(false)
  })

  it('reveals wildcard options when a wildcard-linked old course is selected, and confirms with the chosen option instead of the old code', () => {
    const { onConfirm } = renderModal()

    fireEvent.click(screen.getByRole('radio', { name: /OLD-2/ }))
    expect(screen.getByText('¿Cuál Electiva Profesional deseas usar?')).toBeTruthy()

    const confirmButton = screen.getByRole('button', { name: /Confirmar Homologación/ })
    expect(isDisabled(confirmButton)).toBe(true)

    fireEvent.click(screen.getByRole('radio', { name: /Electiva Profesional 1/ }))
    expect(isDisabled(confirmButton)).toBe(false)

    fireEvent.click(confirmButton)
    expect(onConfirm).toHaveBeenCalledWith('EP-1')
  })

  it('disables a wildcard option that is already completed', () => {
    renderModal({ completedCourses: new Set(['EP-2']) })

    fireEvent.click(screen.getByRole('radio', { name: /OLD-2/ }))

    const ep2Radio = screen.getByRole('radio', { name: /Electiva Profesional 2/ })
    expect(isDisabled(ep2Radio)).toBe(true)
  })

  it('shows a message when there are no registered old equivalents', () => {
    renderModal({
      newCourseCode: 'NEW-SIN-HOMOLOGACION',
      homologationsData: { newToOld: {}, oldToNew: {} },
    })

    expect(screen.getByText('No hay equivalencias registradas para este curso.')).toBeTruthy()
  })
})
