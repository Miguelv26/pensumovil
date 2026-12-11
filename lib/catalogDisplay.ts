import type { Career, CareerView, Faculty } from '@/lib/catalog'

/**
 * Datos de presentacion del catalogo para el diseno de malla: codigo y nombre corto de cada
 * carrera, nombre corto y color de cada facultad, y cuantas versiones de pensum tiene.
 */

/** "Ingeniería de Sistemas (ISIS)" -> "ISIS". */
export function careerCode(career: Pick<Career, 'name'>): string {
  return career.name.match(/\(([A-Z]{3,5})\)\s*$/)?.[1] ?? ''
}

/** "Ingeniería de Sistemas (ISIS)" -> "Ingeniería de Sistemas". */
export function careerShortName(career: Pick<Career, 'name'>): string {
  return career.name.replace(/\s*\([A-Z]{3,5}\)\s*$/, '').trim()
}

/** "Facultad de Ingeniería" -> "Ingeniería"; "Facultad de Medicina y Ciencias de la Salud" -> "Medicina". */
export function facultyShortName(faculty: Pick<Faculty, 'id' | 'name'>): string {
  if (faculty.id === 'medicina') return 'Medicina'
  return faculty.name.replace(/^Facultad de\s+/i, '').trim()
}

// Colores propios de cada facultad para la malla del inicio (no son colores oficiales).
const FACULTY_COLORS: Record<string, string> = {
  ingenieria: '#2E5AAC',
  ciencias: '#1F8A70',
  'ciencias-sociales': '#C2571A',
  arqdis: '#8C6A3F',
  artehum: '#B3346E',
  educacion: '#7A4DB3',
  economia: '#B8860B',
  administracion: '#2F3A57',
  derecho: '#9C2F2F',
  medicina: '#3D8B4A',
  interdisciplinar: '#4F6582',
}

export function facultyColor(facultyId: string): string {
  return FACULTY_COLORS[facultyId] ?? '#4F6582'
}

const relativeLuminance = (hex: string) => {
  const clean = hex.replace('#', '')
  const channels = [0, 2, 4].map(start => parseInt(clean.slice(start, start + 2), 16) / 255)
    .map(value => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

/** Texto de la cinta: blanco si contrasta 4.5:1 con el color; si no, casi negro. */
export function bandTextColor(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#ffffff'
  return 1.05 / (relativeLuminance(hex) + 0.05) >= 4.5 ? '#ffffff' : '#14181F'
}

/** Variables CSS de una tarjeta con cinta (`.m-tarjeta`). */
export function bandStyle(hex: string): Record<string, string> {
  return { '--m-color': hex, '--m-cinta-texto': bandTextColor(hex) }
}

const viewGroupOf = (view: CareerView) => ('variantGroup' in view ? (view.variantGroup as string | undefined) : undefined)

/** Pensums distintos de una carrera (las versiones Calculo/Precalculo de un mismo pensum cuentan una vez). */
export function countPensums(career: Pick<Career, 'views'>): number {
  const keys = new Set(
    career.views.filter(view => view.kind === 'coursemap').map(view => viewGroupOf(view) ?? view.id),
  )
  return keys.size
}

// Como se llaman las versiones en las carreras donde no son "versiones" en el tiempo.
const VERSION_NOUNS: Record<string, [string, string]> = {
  musica: ['énfasis', 'énfasis'],
  'lenguas-y-cultura': ['opción', 'opciones'],
  economia: ['alternativa', 'alternativas'],
}

/** "3 versiones", "18 énfasis"... o vacío si la carrera tiene un solo pensum. */
export function pensumCountLabel(career: Pick<Career, 'id' | 'views'>): string {
  const count = countPensums(career)
  if (count <= 1) return ''
  const [, plural] = VERSION_NOUNS[career.id] ?? ['versión', 'versiones']
  return `${count} ${plural}`
}
