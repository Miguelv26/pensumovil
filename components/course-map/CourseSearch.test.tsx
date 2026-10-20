import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import CourseSearch, { type CourseSearchItem } from './CourseSearch'

const ENTRIES: CourseSearchItem[] = [
  { code: 'MATE-1203', name: 'Cálculo Diferencial', semesterLabel: 'Semestre 2' },
  { code: 'MATE-1214', name: 'Cálculo Integral', semesterLabel: 'Semestre 3', completed: true },
  { code: 'ISIS-1221', name: 'Introducción a la Programación', semesterLabel: 'Semestre 1' },
]

describe('CourseSearch', () => {
  it('muestra resultados mientras se escribe y elige con flechas y Enter', () => {
    const onSelect = vi.fn()
    render(<CourseSearch entries={ENTRIES} onSelect={onSelect} theme="light" />)
    const input = screen.getByRole('combobox')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'calculo' } })
    const options = screen.getAllByRole('option')
    expect(options.map(option => option.textContent)).toEqual([
      'Cálculo DiferencialMATE-1203 · Semestre 2↵',
      'Cálculo IntegralMATE-1214 · Semestre 3✓ completada',
    ])
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id)

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id)
    fireEvent.keyDown(input, { key: 'ArrowUp' })

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith('MATE-1214')
    expect((input as HTMLInputElement).value).toBe('')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('en el campo de escritorio, Escape limpia la busqueda', () => {
    render(<CourseSearch entries={ENTRIES} onSelect={vi.fn()} theme="dark" />)
    const input = screen.getByRole('combobox')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'zzz' } })
    expect(screen.getByText(/Ningún curso coincide\./)).toBeTruthy()

    fireEvent.keyDown(input, { key: 'Escape' })
    expect((input as HTMLInputElement).value).toBe('')
  })

  it('en el panel de celular, Escape lo cierra', () => {
    const onDismiss = vi.fn()
    render(<CourseSearch variant="panel" entries={ENTRIES} onSelect={vi.fn()} onDismiss={onDismiss} theme="light" />)

    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    expect(onDismiss).toHaveBeenCalled()
  })
})
