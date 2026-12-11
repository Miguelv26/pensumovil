export type CourseAccent = {
  border: string
  bg: string
  text: string
}

// Areas de Ingenieria de Sistemas con los colores del plan de estudios oficial del DISC.
export const AREA_ACCENTS: Record<string, CourseAccent> = {
  'programacion y software': { border: '#3390FF', bg: '#E0EEFF', text: '#0B3F80' },
  'inteligencia artificial (ia)': { border: '#6320EE', bg: '#ECE4FD', text: '#3A118F' },
  'infraestructura': { border: '#5E314B', bg: '#F1E7ED', text: '#4A2239' },
  'ciencias de la computacion': { border: '#00AD6F', bg: '#D9F5EA', text: '#00593A' },
  'datos': { border: '#3F5B8E', bg: '#E3E9F4', text: '#25385C' },
  'negocios digitales': { border: '#2DB22D', bg: '#E0F5E0', text: '#1A661A' },
  'proyectos': { border: '#2E4052', bg: '#E3E8EE', text: '#1E2A36' },
  'electivas profesionales': { border: '#9E0022', bg: '#F8E1E5', text: '#6E0018' },
  'fundamentos de ingenieria y ciencias - educacion general': { border: '#5B3400', bg: '#F1E6D9', text: '#4A2B00' },
  'complemento de ingenieria': { border: '#3A3A3A', bg: '#E8E8E8', text: '#262626' },
}

export const normalizeAreaKey = (value: string) => value
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .toLowerCase()
  .trim()

// Alias para normalizar variantes a una clave canonical
export const AREA_ALIASES: Record<string, string> = {
  [normalizeAreaKey('inteligencia artificial')]: normalizeAreaKey('inteligencia artificial (ia)'),
}

export const resolveAreaAccentKey = (area: string) => {
  const nk = normalizeAreaKey(area)
  return AREA_ALIASES[nk] ?? nk
}

/**
 * Nombre legible de un area. Las claves de configuracion vienen normalizadas (minusculas, sin
 * tildes), asi que se prefiere el nombre tal como aparece en los cursos del pensum
 * ("Programación y Software"); si no hay, se usa la clave con la primera letra en mayuscula.
 */
export const formatAreaLabel = (area: string, labelsByKey?: Map<string, string>) => {
  const fromCourses = labelsByKey?.get(resolveAreaAccentKey(area))
  if (fromCourses) return fromCourses
  const trimmed = area.trim()
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

export const hexToRgba = (hex: string, alpha: number) => {
  const cleaned = hex.replace('#', '')
  const bigint = parseInt(cleaned.length === 3 ? cleaned.split('').map(c => c + c).join('') : cleaned, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}