export type CourseAccent = {
  border: string
  bg: string
  text: string
}

export const AREA_ACCENTS: Record<string, CourseAccent> = {
  'programacion y software': { border: '#3b82f6', bg: '#dbeafe', text: '#1e3a8a' },
  'inteligencia artificial (ia)': { border: '#6d28d9', bg: '#ede9fe', text: '#4c1d95' },
  'infraestructura': { border: '#6b2e53', bg: '#f3e8ef', text: '#4a1235' },
  'ciencias de la computacion': { border: '#0f9f74', bg: '#d1fae5', text: '#065f46' },
  'datos': { border: '#3b5c99', bg: '#dbe4f6', text: '#1e3a73' },
  'negocios digitales': { border: '#2eb548', bg: '#dcfce7', text: '#166534' },
  'proyectos': { border: '#2f4258', bg: '#e2e8f0', text: '#1e293b' },
  'electivas profesionales': { border: '#ef5a6f', bg: '#ffe4e8', text: '#9f1239' },
  'fundamentos de ingenieria y ciencias - educacion general': { border: '#7a4a00', bg: '#f3e4cc', text: '#78350f' },
  'complemento de ingenieria': { border: '#4a67a8', bg: '#dbeafe', text: '#1e3a8a' },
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