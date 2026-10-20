import { render, screen, waitFor } from '@testing-library/react'
import { DndContext } from '@dnd-kit/core'
import { describe, expect, it } from 'vitest'

import SemesterColumn from './SemesterColumn'

function renderColumn(props: Partial<Parameters<typeof SemesterColumn>[0]> = {}) {
  return render(
    <DndContext>
      <SemesterColumn semester={3} credits={0} totalCredits={21} courseCodes={[]} hasCourses={false} {...props}>
        {null}
      </SemesterColumn>
    </DndContext>
  )
}

describe('SemesterColumn: semestre lleno', () => {
  it('shows the full badge while dragging a course that does not fit', () => {
    renderColumn({ dragOverflow: { total: 24, max: 21 } })
    expect(screen.getByTestId('semester-full-badge').textContent).toContain('quedaría con 24 de 21 créditos máximos')
  })

  it('shakes and turns red when a move is rejected', async () => {
    const { container } = renderColumn({ rejectionKey: 1 })
    const card = container.querySelector('.semester-card') as HTMLElement

    expect(card.className).toContain('ring-rose-400')
    await waitFor(() => expect(card.style.transform).toMatch(/translateX\(-?\d/))
  })
})
