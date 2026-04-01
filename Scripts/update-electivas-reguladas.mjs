import fs from 'node:fs'
import path from 'node:path'

const SOURCE_URL = 'https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas'
const OUTPUT_FILE = path.resolve('data/faculties/ingenieria/isis/electives-science-isis.json')

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&aacute;/gi, 'á')
    .replace(/&eacute;/gi, 'é')
    .replace(/&iacute;/gi, 'í')
    .replace(/&oacute;/gi, 'ó')
    .replace(/&uacute;/gi, 'ú')
    .replace(/&Aacute;/gi, 'Á')
    .replace(/&Eacute;/gi, 'É')
    .replace(/&Iacute;/gi, 'Í')
    .replace(/&Oacute;/gi, 'Ó')
    .replace(/&Uacute;/gi, 'Ú')
    .replace(/&ntilde;/gi, 'ñ')
    .replace(/&Ntilde;/gi, 'Ñ')
    .replace(/&times;/gi, 'x')
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
}

function stripTags(html) {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function normalizeSemester(raw) {
  const m = raw.match(/(\d{4})-(10|20)/)
  if (!m) return null
  const year = m[1]
  const term = m[2] === '10' ? '1' : '2'
  return `${year}-${term}`
}

function normalizeCode(value) {
  const cleaned = value.toUpperCase().replace(/\s+/g, '').replace(/[^\w-]/g, '')
  const m = cleaned.match(/^([A-Z]{4})-?(\d{4})$/)
  if (!m) return null
  return `${m[1]}-${m[2]}`
}

function extractRowsFromSection(sectionHtml) {
  const rows = []
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let rowMatch
  while ((rowMatch = rowRegex.exec(sectionHtml))) {
    const row = rowMatch[1]
    const cells = []
    const cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi
    let cellMatch
    while ((cellMatch = cellRegex.exec(row))) {
      cells.push(stripTags(cellMatch[1]))
    }
    if (cells.length < 2) continue

    const code = normalizeCode(cells[0])
    const name = cells[1]?.trim()
    if (!code || !name) continue

    rows.push({ code, name })
  }
  return rows
}

function extractRowsFromLegacyText(sectionHtml) {
  const sectionText = stripTags(sectionHtml)
  if (!sectionText) return []

  // Inserta saltos antes de codigos tipo ABCD-1234 o ABCD 1234
  const prepared = sectionText
    .replace(/([A-Z]{4})\s*-?\s*(\d{4})/g, '\n$1-$2 ')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

  const rows = []
  for (const line of prepared) {
    const m = line.match(/^([A-Z]{4}-\d{4})\s+(.+)$/)
    if (!m) continue
    const code = normalizeCode(m[1])
    const name = m[2]?.trim()
    if (!code || !name) continue
    rows.push({ code, name })
  }

  return rows
}

function uniqByCodeAndName(courses) {
  const seen = new Set()
  const out = []
  for (const c of courses) {
    const key = `${c.code}__${c.name}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(c)
  }
  return out
}

function sortSemesterKeysDesc(keys) {
  return [...keys].sort((a, b) => {
    const [ya, ta] = a.split('-').map(Number)
    const [yb, tb] = b.split('-').map(Number)
    if (ya !== yb) return yb - ya
    return tb - ta
  })
}

function sliceUntilNextTabPane(sectionHtml) {
  const nextTabOffset = sectionHtml.slice(1).search(/<div[^>]+class=["'][^"']*tab-pane fade/i)
  if (nextTabOffset < 0) return sectionHtml
  return sectionHtml.slice(0, nextTabOffset + 1)
}

async function main() {
  const res = await fetch(SOURCE_URL, {
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; PensuMovilBot/1.0)',
    },
  })

  if (!res.ok) {
    throw new Error(`No se pudo descargar la pagina (${res.status})`)
  }

  let html = await res.text()
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')

  const semesterHeadingRegex = /<h2[^>]*>\s*(?:&nbsp;|\s)*Cursos electivos\s+([^<]+?)\s*<\/h2>/gi
  const matches = []
  let match
  while ((match = semesterHeadingRegex.exec(html))) {
    matches.push({
      raw: stripTags(match[1]),
      start: match.index,
      end: semesterHeadingRegex.lastIndex,
    })
  }

  const semesters = {}
  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i]
    const next = matches[i + 1]
    const semesterKey = normalizeSemester(current.raw)
    if (!semesterKey) continue

    const blockEnd = next ? next.start : html.length
    const blockHtml = html.slice(current.end, blockEnd)

    const sciAnchor = /Cr[eé]ditos de electivas ci[eé]nt[ií]ficas/i
    const legacyScienceHeadingAnchor = /<h3[^>]*>\s*Electivas en Ciencias(?:\s*\([^<]*\))?/i
    const legacySciAnchor = /Electivas en Ciencias/i
    const notesAnchor = /<h4[^>]*>\s*Notas\s*<\/h4>/i

    const modernStart = blockHtml.search(sciAnchor)
    const legacyHeadingStart = blockHtml.search(legacyScienceHeadingAnchor)
    const legacyStart = legacyHeadingStart >= 0 ? legacyHeadingStart : blockHtml.search(legacySciAnchor)
    const isModernSection = modernStart >= 0
    const sectionStart = isModernSection ? modernStart : legacyStart

    if (sectionStart < 0) continue

    const afterSci = blockHtml.slice(sectionStart)
    const sectionScoped = isModernSection ? afterSci : sliceUntilNextTabPane(afterSci)

    const notesStart = sectionScoped.search(notesAnchor)
    const sciSection = notesStart >= 0 ? sectionScoped.slice(0, notesStart) : sectionScoped

    const extracted = extractRowsFromSection(sciSection)
    const extractedWithFallback = extracted.length > 0 ? extracted : extractRowsFromLegacyText(sciSection)
    const unique = uniqByCodeAndName(extractedWithFallback)

    if (unique.length > 0) {
      semesters[semesterKey] = unique
    }
  }

  if (!Object.keys(semesters).length) {
    throw new Error('No se encontraron electivas cientificas parseables. Revisa cambios en el HTML de origen.')
  }

  const ordered = {}
  for (const key of sortSemesterKeysDesc(Object.keys(semesters))) {
    ordered[key] = semesters[key]
  }

  const payload = { semesters: ordered }
  fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')

  console.log(`OK: actualizado ${OUTPUT_FILE}`)
  console.log(`Semestres encontrados: ${Object.keys(ordered).join(', ')}`)
}

main().catch(err => {
  console.error('ERROR:', err.message)
  process.exit(1)
})
