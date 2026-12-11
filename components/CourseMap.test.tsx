import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import CourseMap from './CourseMap'
import { buildIndexes } from '@/lib/graph'
import { ThemeProvider } from '@/lib/themeContext'
import { buildShareHash } from '@/lib/planShare'
import { addHomologation, getCompletedCourses, saveCompletedCourses } from '@/lib/storage'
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
//
// Dentro de ese contenedor, ademas, el carrusel de escritorio (SemesterColumnsGrid) y la lista
// vertical movil (MobileSemesterList) renderizan los MISMOS cursos/semestres en paralelo (uno
// oculto via `hidden sm:block` / `sm:hidden`, tambien invisible para jsdom) — por eso estos tests,
// que ejercitan interacciones especificas del carrusel de escritorio (tarjetas .course-node, el
// gap "+" entre columnas), acotan ademas a [data-testid="semester-columns-desktop"].
// El menu ⋯ de escritorio (el de celular abre una hoja y no tiene aria-haspopup).
const desktopMenuTrigger = () =>
  screen.getAllByRole('button', { name: 'Más opciones' }).find(button => button.getAttribute('aria-haspopup') === 'menu') as HTMLElement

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

    const desktop = within(screen.getByTestId('semester-columns-desktop'))
    expect(desktop.getByText('Semestre 1')).toBeTruthy()
    expect(desktop.getByText('Semestre 2')).toBeTruthy()
    expect(desktop.getByText('Curso Base')).toBeTruthy()
    expect(desktop.getByText('Curso Dependiente')).toBeTruthy()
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

    const desktop = within(screen.getByTestId('semester-columns-desktop'))
    const baseCourseCard = desktop.getByText('Curso Base').closest('.course-node')
    expect(baseCourseCard).not.toBeNull()

    // Clic en la tarjeta abre el detalle; el circulo de la cinta la marca.
    fireEvent.click(within(baseCourseCard as HTMLElement).getByRole('button', { name: /como aprobada/ }))

    await waitFor(() => {
      const stored = localStorage.getItem('prereq-radar-completed-courses-test-coursemap-toggle')
      expect(stored).not.toBeNull()
      expect(JSON.parse(stored ?? '[]')).toContain('A')
    })
  })
})

describe('marcar semestre completo', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  function renderMap(storageKey: string) {
    render(
      <ThemeProvider>
        <CourseMap indexes={buildIndexes(COURSES)} storageKey={storageKey} courses={COURSES} helpPanelId={null} />
      </ThemeProvider>
    )
  }

  function semesterCompleteButtons() {
    return within(screen.getByTestId('semester-columns-desktop')).getAllByLabelText('Marcar semestre completo')
  }

  it('does not mark a semester whose courses are still locked', async () => {
    renderMap('test-semester-locked')
    await waitFor(() => expect(screen.queryByText('Cargando...')).toBeNull())

    // Semestre 2 tiene a B, que requiere A (sin aprobar).
    const semester2Button = semesterCompleteButtons()[1] as HTMLButtonElement
    expect(semester2Button.disabled).toBe(true)
    expect(semester2Button.title).toContain('B')

    fireEvent.click(semester2Button)
    expect(getCompletedCourses('test-semester-locked').has('B')).toBe(false)
  })

  it('allows it once the courses are unlocked', async () => {
    saveCompletedCourses(new Set(['A']), 'test-semester-unlocked')
    renderMap('test-semester-unlocked')
    await waitFor(() => expect(screen.queryByText('Cargando...')).toBeNull())

    const semester2Button = semesterCompleteButtons()[1] as HTMLButtonElement
    await waitFor(() => expect(semester2Button.disabled).toBe(false))
    fireEvent.click(semester2Button)

    await waitFor(() => expect(getCompletedCourses('test-semester-unlocked').has('B')).toBe(true))
  })
})

describe('cursos homologables del pensum antiguo', () => {
  // B requiere A y viene marcado como homologable en el dataset (como en courses-isis-old.json).
  const OLD_COURSES: Course[] = COURSES.map(course => (course.code === 'B' ? { ...course, isHomologable: true } : course))

  beforeEach(() => {
    localStorage.clear()
  })

  function renderOldMap(storageKey: string) {
    render(
      <ThemeProvider>
        <CourseMap indexes={buildIndexes(OLD_COURSES)} storageKey={storageKey} courses={OLD_COURSES} helpPanelId={null} isOldCurriculum />
      </ThemeProvider>
    )
  }

  async function clickCard(code: string) {
    await waitFor(() => expect(screen.queryByText('Cargando...')).toBeNull())
    const card = await waitFor(() => {
      const found = document.querySelector(`[data-testid="semester-columns-desktop"] [data-course-code="${code}"]`)
      expect(found).not.toBeNull()
      return found as HTMLElement
    })
    fireEvent.click(card.querySelector('.m-check') as HTMLElement)
  }

  it('does not let a locked course be marked just because it is homologable', async () => {
    renderOldMap('test-old-locked')
    await clickCard('B')
    expect(getCompletedCourses('test-old-locked').has('B')).toBe(false)
  })

  it('lets a locked course be toggled once it is homologated', async () => {
    addHomologation('NEW-1', 'B', 'test-old-homologated')
    renderOldMap('test-old-homologated')
    await clickCard('B')
    await waitFor(() => expect(getCompletedCourses('test-old-homologated').has('B')).toBe(true))
  })
})

describe('semestre lleno (máximo de créditos)', () => {
  // Dos cursos de 15 créditos sin prerrequisitos: juntos (30) pasan el tope por defecto (25).
  const HEAVY: Course[] = [
    { code: 'H1', name: 'Pesado Uno', credits: 15, prereq: [], coreq: [], category: ['Test'], semester: 1 },
    { code: 'H2', name: 'Pesado Dos', credits: 15, prereq: [], coreq: [], category: ['Test'], semester: 2 },
  ]

  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
  })

  it('shows a message and marks the semester instead of a browser alert', async () => {
    render(
      <ThemeProvider>
        <CourseMap indexes={buildIndexes(HEAVY)} storageKey="test-full-semester" courses={HEAVY} helpPanelId={null} />
      </ThemeProvider>
    )
    await waitFor(() => expect(screen.queryByText('Cargando...')).toBeNull())

    // Abre el detalle de H2 en movil y usa "Mover a otro semestre" hacia el semestre 1.
    const row = await waitFor(() => {
      const found = [...document.querySelectorAll('[data-course-code="H2"]')].find(el => !el.closest('[data-testid="semester-columns-desktop"]') && !el.closest('[data-testid="course-map-print-view"]'))
      expect(found).toBeTruthy()
      return found as HTMLElement
    })
    fireEvent.click(row)
    fireEvent.click((await screen.findAllByRole('button', { name: /Mover a otro semestre/ }))[0])

    const semester1Option = (await screen.findAllByText('Semestre 1')).map(el => el.closest('button')).find(btn => btn?.closest('.fixed')) as HTMLButtonElement
    expect(semester1Option.disabled).toBe(true)
    expect(semester1Option.textContent).toContain('Semestre lleno')
    expect(window.alert).not.toHaveBeenCalled()
  })
})

// Cubre los handlers de exportar/compartir plan (antes con 0% de cobertura directa) y el flujo
// de detectar un enlace compartido en el hash. jsdom no implementa window.print/location.reload
// (lanzan "Not implemented" via el virtual console si no se mockean), igual que alert/confirm.
describe('exportar / compartir plan', () => {
  const STORAGE_KEY = 'test-coursemap-share'
  const originalLocation = window.location

  beforeEach(() => {
    localStorage.clear()
    // jsdom's real window.location.reload throws "Cannot redefine property" if spied on
    // directly (its descriptor is non-configurable) and its navigation methods are stubbed to
    // report "Not implemented" — so the whole object is swapped for a plain, mutable mock for
    // this describe block, restored in afterEach.
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: {
        origin: 'http://localhost:3000',
        pathname: '/test-course-map',
        search: '',
        hash: '',
        reload: vi.fn(),
      },
    })
    vi.spyOn(history, 'replaceState')
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(window, 'prompt').mockImplementation(() => null)
    vi.spyOn(window, 'print').mockImplementation(() => {})
  })

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: originalLocation,
    })
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  async function renderMap(storageKey: string = STORAGE_KEY) {
    render(
      <ThemeProvider>
        <CourseMap
          indexes={buildIndexes(COURSES)}
          storageKey={storageKey}
          courses={COURSES}
          helpPanelId={null}
        />
      </ThemeProvider>
    )
    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).toBeNull()
    })
  }

  function buildValidHash(overrides: { storageKey: string; completedCourses: string[] }) {
    return `#${buildShareHash({
      v: 1,
      storageKey: overrides.storageKey,
      completedCourses: overrides.completedCourses,
      optionalChoices: [],
      homologations: [],
    })}`
  }

  it('calls window.print when "Exportar PDF" is clicked', async () => {
    await renderMap()

    fireEvent.click(desktopMenuTrigger())
    fireEvent.click(screen.getByRole('menuitem', { name: /Descargar PDF/ }))

    expect(window.print).toHaveBeenCalledTimes(1)
  })

  it('falls back to window.prompt with the share URL when navigator.clipboard is unavailable', async () => {
    await renderMap()

    fireEvent.click(screen.getAllByRole('button', { name: /Compartir/ })[0])

    await waitFor(() => {
      expect(window.prompt).toHaveBeenCalledTimes(1)
    })
    const [, url] = (window.prompt as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toContain('#plan=')
  })

  it('copies the link to the clipboard and alerts on success when navigator.clipboard is available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    await renderMap()

    fireEvent.click(screen.getAllByRole('button', { name: /Compartir/ })[0])

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Enlace copiado al portapapeles'))
    })
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(window.prompt).not.toHaveBeenCalled()
  })

  it('alerts and clears the hash when the shared-plan link is corrupted', async () => {
    window.location.hash = '#plan=garbage'

    await renderMap()

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('no es válido o está dañado'))
    })
    expect(history.replaceState).toHaveBeenCalledWith(null, '', '/test-course-map')
  })

  it('alerts and clears the hash when the shared plan targets a different storageKey', async () => {
    window.location.hash = buildValidHash({ storageKey: 'otra-carrera', completedCourses: ['A'] })

    await renderMap(STORAGE_KEY)

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('carrera o vista diferente'))
    })
    expect(history.replaceState).toHaveBeenCalledWith(null, '', '/test-course-map')
    expect(localStorage.getItem(`prereq-radar-completed-courses-${STORAGE_KEY}`)).toBeNull()
  })

  it('applies a shared plan without asking for confirmation when there is no existing progress', async () => {
    window.location.hash = buildValidHash({ storageKey: STORAGE_KEY, completedCourses: ['A'] })

    await renderMap(STORAGE_KEY)

    await waitFor(() => {
      expect(window.location.reload).toHaveBeenCalledTimes(1)
    })
    expect(window.confirm).not.toHaveBeenCalled()
    expect(getCompletedCourses(STORAGE_KEY).has('A')).toBe(true)
  })

  it('asks for confirmation and keeps existing progress when the user declines', async () => {
    saveCompletedCourses(new Set(['B']), STORAGE_KEY)
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    window.location.hash = buildValidHash({ storageKey: STORAGE_KEY, completedCourses: ['A'] })

    await renderMap(STORAGE_KEY)

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalledTimes(1)
    })
    expect(window.location.reload).not.toHaveBeenCalled()
    expect(getCompletedCourses(STORAGE_KEY).has('B')).toBe(true)
    expect(getCompletedCourses(STORAGE_KEY).has('A')).toBe(false)
  })
})

// Menu "Mas" de la barra de escritorio: acciones secundarias detras de un boton con teclado.
describe('menú "Más" de la barra de herramientas', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  async function renderMap() {
    render(
      <ThemeProvider>
        <CourseMap
          indexes={buildIndexes(COURSES)}
          storageKey="test-coursemap-more-menu"
          courses={COURSES}
          helpPanelId={null}
        />
      </ThemeProvider>
    )
    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).toBeNull()
    })
  }

  it('opens with focus on the first item, moves with arrows and closes on Escape returning focus', async () => {
    await renderMap()
    const trigger = desktopMenuTrigger()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(trigger)
    const menu = screen.getByRole('menu')
    const items = within(menu).getAllByRole('menuitem')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(items[0])

    fireEvent.keyDown(menu, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items[items.length - 1])
    expect(items[items.length - 1].textContent).toContain('Desmarcar todas las materias')

    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('runs the selected action and closes the menu', async () => {
    saveCompletedCourses(new Set(['A']), 'test-coursemap-more-menu')
    await renderMap()

    fireEvent.click(desktopMenuTrigger())
    fireEvent.click(screen.getByRole('menuitem', { name: /Desmarcar todas las materias/ }))

    expect(screen.queryByRole('menu')).toBeNull()
    await waitFor(() => {
      expect(getCompletedCourses('test-coursemap-more-menu').size).toBe(0)
    })
  })
})

// El boton "+" entre columnas esta oculto solo visualmente (opacidad/ancho via CSS), asi que
// existe en el DOM siempre y se puede hacer clic directo sin simular :hover.
describe('insertar semestre entre columnas', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('inserta un semestre vacio entre los dos semestres del fixture al hacer clic en el "+" del gap', async () => {
    render(
      <ThemeProvider>
        <CourseMap
          indexes={buildIndexes(COURSES)}
          storageKey="test-coursemap-insert-semester"
          courses={COURSES}
          helpPanelId={null}
        />
      </ThemeProvider>
    )

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).toBeNull()
    })

    const desktop = within(screen.getByTestId('semester-columns-desktop'))
    expect(desktop.queryByText('Semestre 3')).toBeNull()

    fireEvent.click(desktop.getByTitle('Insertar semestre aquí'))

    await waitFor(() => {
      expect(desktop.getByText('Semestre 3')).toBeTruthy()
    })
    // El semestre 2 original (con "Curso Dependiente") pasa a ser el 3; el nuevo, vacio, queda como "Semestre 2".
    expect(desktop.getByText('Semestre 1')).toBeTruthy()
    expect(desktop.getByText('Semestre 2')).toBeTruthy()
  })
})

describe('materias de "una de las dos" (Web o Sistemas Empresariales)', () => {
  const ALTERNATIVES: Course[] = [
    { code: 'ISIS-3425', name: 'Sistemas Empresariales', credits: 3, prereq: [], coreq: [], category: ['Test'], semester: 1, optionalGroup: 'web-empresarial', isOptional: true },
    { code: 'ISIS-3710', name: 'Programación con Tecnologías Web', credits: 3, prereq: [], coreq: [], category: ['Test'], semester: 1, optionalGroup: 'web-empresarial', isOptional: true },
  ]

  const cardOf = (code: string) =>
    document.querySelector(`[data-testid="semester-columns-desktop"] [data-course-code="${code}"]`) as HTMLElement

  it('shows the other one as not needed but still lets the student mark it', async () => {
    localStorage.clear()
    saveCompletedCourses(new Set(['ISIS-3710']), 'test-web-empresarial')
    render(
      <ThemeProvider>
        <CourseMap indexes={buildIndexes(ALTERNATIVES)} storageKey="test-web-empresarial" courses={ALTERNATIVES} helpPanelId={null} />
      </ThemeProvider>
    )
    await waitFor(() => expect(cardOf('ISIS-3425')).not.toBeNull())

    expect(cardOf('ISIS-3425').className).toContain('no-necesaria')
    expect(cardOf('ISIS-3425').textContent).toContain('No es necesaria: ya viste ISIS-3710')
    expect(cardOf('ISIS-3710').className).not.toContain('no-necesaria')

    // Sigue habilitada: se puede marcar (y la app pregunta como cuenta la segunda).
    const markButton = within(cardOf('ISIS-3425')).getByRole('button', { name: /como aprobada/ })
    expect((markButton as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(markButton)
    await waitFor(() => expect(getCompletedCourses('test-web-empresarial').has('ISIS-3425')).toBe(true))
  })
})
