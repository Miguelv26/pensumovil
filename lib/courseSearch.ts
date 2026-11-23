export type CourseSearchEntry = {
  code: string
  name: string
  // Otros codigos del mismo curso (por ejemplo el codigo anterior a la reforma 2026-20).
  aliases?: string[]
}

export type CourseSearchMatch<T extends CourseSearchEntry = CourseSearchEntry> = {
  entry: T
  // Rangos [inicio, fin) del nombre original que coinciden con la busqueda, para resaltarlos.
  nameRanges: Array<[number, number]>
  // Codigo alterno que coincidio, cuando el curso se encontro por el y no por su codigo o nombre.
  matchedAlias?: string
}

const WORD_CHAR = /[\p{L}\p{N}]/u
const NON_ALPHANUMERIC = /[^\p{L}\p{N}]/gu

// Misma normalizacion que normalizeAreaKey (lib/courseAccents.ts), pero caracter por caracter:
// guarda en que posicion del texto original empieza cada caracter normalizado, para poder
// resaltar la coincidencia sobre el nombre con mayusculas y tildes.
function fold(text: string) {
  let folded = ''
  const origins: number[] = []
  let offset = 0
  for (const char of text) {
    const piece = char.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    for (let i = 0; i < piece.length; i += 1) origins.push(offset)
    folded += piece
    offset += char.length
  }
  return { folded, origins, length: text.length }
}

// Sin tildes, en minusculas y solo letras y numeros: "isis1221", "ISIS 1221" e "isis-1221"
// encuentran ISIS-1221.
const compactCode = (value: string) => fold(value).folded.replace(NON_ALPHANUMERIC, '')

const isWordStart = (text: string, index: number) => index === 0 || !WORD_CHAR.test(text[index - 1])

// Primera aparicion de `token`, preferiendo una que empiece palabra ("dat" en "Bases de Datos"
// marca "Datos" y no el "dat" de un "Validatos" anterior).
function findToken(text: string, token: string) {
  let first = -1
  let index = text.indexOf(token)
  while (index !== -1) {
    if (isWordStart(text, index)) return { index, atWordStart: true }
    if (first === -1) first = index
    index = text.indexOf(token, index + 1)
  }
  return first === -1 ? null : { index: first, atWordStart: false }
}

function mergeRanges(ranges: Array<[number, number]>) {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0])
  const merged: Array<[number, number]> = []
  for (const range of sorted) {
    const last = merged[merged.length - 1]
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([...range])
  }
  return merged
}

/**
 * Cursos que coinciden con `query` por codigo o nombre, sin distinguir mayusculas ni tildes,
 * ordenados de mejor a peor coincidencia (a igual puntaje se conserva el orden de `entries`,
 * que en el mapa es el orden de los semestres):
 *   0. codigo exacto        1. el codigo empieza por la busqueda
 *   2. el nombre empieza por la busqueda
 *   3. cada palabra buscada empieza una palabra del nombre
 *   4. el codigo contiene la busqueda    5. el resto
 * Con varias palabras, cada una debe aparecer en el nombre o en el codigo ("datos isis").
 */
export function searchCourses<T extends CourseSearchEntry>(entries: readonly T[], query: string): CourseSearchMatch<T>[] {
  const normalizedQuery = fold(query).folded.trim().replace(/\s+/g, ' ')
  if (!normalizedQuery) return []
  const tokens = normalizedQuery.split(' ')
  const compactQuery = normalizedQuery.replace(NON_ALPHANUMERIC, '')

  const ranked: Array<{ match: CourseSearchMatch<T>; rank: number; order: number }> = []

  entries.forEach((entry, order) => {
    const name = fold(entry.name)
    const code = compactCode(entry.code)
    const codeHit = compactQuery.length > 0 && code.includes(compactQuery)

    const nameRanges: Array<[number, number]> = []
    let everyTokenAtWordStart = true
    let everyTokenFound = true
    for (const token of tokens) {
      const found = findToken(name.folded, token)
      if (found) {
        const end = found.index + token.length
        nameRanges.push([name.origins[found.index], end < name.origins.length ? name.origins[end] : name.length])
        if (!found.atWordStart) everyTokenAtWordStart = false
        continue
      }
      everyTokenAtWordStart = false
      const compactToken = token.replace(NON_ALPHANUMERIC, '')
      if (!compactToken || !code.includes(compactToken)) {
        everyTokenFound = false
        break
      }
    }

    // Codigos alternos (equivalencias): solo cuentan si el codigo y el nombre no coinciden.
    const matchedAlias = !codeHit && !everyTokenFound && compactQuery
      ? entry.aliases?.find(alias => compactCode(alias).includes(compactQuery))
      : undefined
    if (!codeHit && !everyTokenFound && !matchedAlias) return

    let rank = 5
    if (code === compactQuery) rank = 0
    else if (compactQuery && code.startsWith(compactQuery)) rank = 1
    else if (matchedAlias && compactCode(matchedAlias).startsWith(compactQuery)) rank = 1
    else if (name.folded.startsWith(normalizedQuery)) rank = 2
    else if (everyTokenFound && everyTokenAtWordStart) rank = 3
    else if (codeHit) rank = 4

    ranked.push({
      match: { entry, nameRanges: everyTokenFound ? mergeRanges(nameRanges) : [], ...(matchedAlias ? { matchedAlias } : {}) },
      rank,
      order,
    })
  })

  return ranked
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map(item => item.match)
}
