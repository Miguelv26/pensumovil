import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import CareerMenuPage from './page'

describe('CareerMenuPage', () => {
  it('shows 134 credits for ISIS old curriculum card using configured academic logic', async () => {
    const page = await CareerMenuPage({
      params: Promise.resolve({ faculty: 'ingenieria', career: 'isis' }),
    })

    render(page)

    const oldPlanTitle = screen.getByText(/pensum disc antiguo/i)
    const oldPlanCard = oldPlanTitle.closest<HTMLElement>('.menu-option-card')

    expect(oldPlanCard).not.toBeNull()
    if (!oldPlanCard) return

    const scoped = within(oldPlanCard)
    expect(scoped.getByText('134')).toBeTruthy()
    expect(scoped.queryByText('137')).toBeNull()
  })

  it('groups the Calculo and Precalculo versions of a pensum in one card with a switch', async () => {
    window.localStorage.clear()
    const page = await CareerMenuPage({
      params: Promise.resolve({ faculty: 'ingenieria', career: 'isis' }),
    })

    render(page)

    // Una tarjeta por pensum (2026, 2025-2, antiguo) y no una por cada version de ingreso.
    expect(screen.getAllByRole('radiogroup', { name: /cómo ingresaste/i })).toHaveLength(3)

    const oldPlanCard = screen.getByText(/pensum disc antiguo/i).closest<HTMLElement>('.menu-option-card')
    expect(oldPlanCard).not.toBeNull()
    if (!oldPlanCard) return
    const scoped = within(oldPlanCard)
    expect(scoped.getByRole('link', { name: /abrir pensum disc antiguo/i }).getAttribute('href')).toBe('/ingenieria/isis/antiguo')

    fireEvent.click(scoped.getByRole('radio', { name: 'Precálculo' }))

    expect(scoped.getByRole('link', { name: /abrir pensum disc antiguo/i }).getAttribute('href')).toBe('/ingenieria/isis/antiguo-precalculo')
    expect(window.localStorage.getItem('pensum-entry-preference')).toBe('precalculo')
  })
})
