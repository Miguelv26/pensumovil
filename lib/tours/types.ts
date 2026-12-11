export type TourStep = {
  element?: string
  popover: {
    title?: string
    description: string
    side?: 'top' | 'right' | 'bottom' | 'left'
    align?: 'start' | 'center' | 'end'
  }
}
