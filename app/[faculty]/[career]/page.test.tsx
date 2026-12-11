import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ThemeProvider } from '@/lib/themeContext'
import CareerMenuPage from './page'

const renderIsis = async () => {
  const page = await CareerMenuPage({
    params: Promise.resolve({ faculty: 'ingenieria', career: 'isis' }),
  })
  render(<ThemeProvider>{page}</ThemeProvider>)
}

describe('CareerMenuPage', () => {
  it('shows 134 credits for ISIS old curriculum card using configured academic logic', async () => {
    window.localStorage.clear()
    await renderIsis()

    const oldPlanCard = screen.getByRole('link', { name: /abrir pensum disc antiguo/i })
    expect(within(oldPlanCard).getByText('134 cr')).toBeTruthy()
    expect(within(oldPlanCard).queryByText('137 cr')).toBeNull()
  })

  it('shows one card per pensum and one question for Calculo or Precalculo', async () => {
    window.localStorage.clear()
    await renderIsis()

    // Una tarjeta por pensum (2026-2, 2025-2, antiguo) y no una por cada version de ingreso.
    expect(screen.getAllByRole('link', { name: /^abrir pensum/i })).toHaveLength(3)
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1)

    const oldPlanLink = () => screen.getByRole('link', { name: /abrir pensum disc antiguo/i })
    expect(oldPlanLink().getAttribute('href')).toBe('/ingenieria/isis/antiguo')

    fireEvent.click(screen.getByRole('radio', { name: 'Precálculo' }))

    expect(oldPlanLink().getAttribute('href')).toBe('/ingenieria/isis/antiguo-precalculo')
    expect(window.localStorage.getItem('pensum-entry-preference')).toBe('precalculo')
  })

  it('labels each version with when students entered', async () => {
    window.localStorage.clear()
    await renderIsis()

    expect(screen.getByText('Desde 2026-2')).toBeTruthy()
    expect(screen.getByText('Entre 2025-2 y 2026-1')).toBeTruthy()
    expect(screen.getByText('Antes de 2025-2')).toBeTruthy()
  })
})
