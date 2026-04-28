import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import CareerMenuPage from './page'

describe('CareerMenuPage', () => {
  it('shows 134 credits for ISIS old curriculum card using configured academic logic', async () => {
    const page = await CareerMenuPage({
      params: Promise.resolve({ faculty: 'ingenieria', career: 'isis' }),
    })

    render(page)

    const oldPlanTitle = screen.getByText(/pensum disc antiguo/i)
    const oldPlanCard = oldPlanTitle.closest('a')

    expect(oldPlanCard).not.toBeNull()
    if (!oldPlanCard) return

    const scoped = within(oldPlanCard)
    expect(scoped.getByText('134')).toBeTruthy()
    expect(scoped.queryByText('137')).toBeNull()
  })
})
