/**
 * Aplica una propuesta de cambio al pensum oficial que llega como issue de GitHub (issue form
 * `.github/ISSUE_TEMPLATE/propuesta-pensum.yml`). Lo corre `.github/workflows/pensum-proposal.yml`:
 *
 *   ISSUE_BODY="..." npx tsx Scripts/apply-pensum-proposal.ts
 *
 * Seguridad: el cuerpo del issue es entrada no confiable. Solo se parsea un bloque JSON (nunca se
 * ejecuta nada de el), se sanitiza con sanitizeCurriculumEdits, y el archivo a modificar se
 * resuelve EXCLUSIVAMENTE desde data/faculties/index.json — el issue no puede elegir rutas.
 *
 * Salidas: reescribe el JSON del dataset, escribe un resumen en markdown en $SUMMARY_PATH (para
 * comentarlo en el issue) y `ok`/`file` en $GITHUB_OUTPUT. Sale con codigo 1 si la propuesta no
 * es valida.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { getCareerViews } from '@/lib/catalog'
import { applyCurriculumEdits, countEdits, findEditIssues, summarizeEdits } from '@/lib/curriculumEdits'
import { extractProposalEdits } from '@/lib/pensumProposal'
import type { CoursesDataset } from '@/lib/types'

const DATA_ROOT = path.resolve(__dirname, '..', 'data', 'faculties')

export type ProposalResult =
  | { ok: true; filePath: string; content: string; summary: string }
  | { ok: false; summary: string }

function failure(reason: string, details: string[] = []): ProposalResult {
  const list = details.map(line => `- ${line}`).join('\n')
  return {
    ok: false,
    summary: `❌ **No se pudo procesar la propuesta.** ${reason}${list ? `\n\n${list}` : ''}\n\nEdita el issue para corregirla y el bot la volverá a revisar.`,
  }
}

/** Ruta del dataset de una vista `coursemap`, resuelta solo desde el catalogo. */
export function resolveDatasetPath(faculty: string, career: string, view: string): string | null {
  const definition = getCareerViews(faculty, career).find(candidate => candidate.id === view)
  if (!definition || definition.kind !== 'coursemap' || !definition.file) return null

  const resolved = path.resolve(DATA_ROOT, faculty, career, definition.file)
  // Defensa extra: aunque el catalogo es nuestro, nunca escribir fuera de data/faculties.
  if (!resolved.startsWith(DATA_ROOT + path.sep)) return null
  return resolved
}

export function applyProposal(
  issueBody: string,
  readFile: (filePath: string) => string = filePath => readFileSync(filePath, 'utf8'),
): ProposalResult {
  const edits = extractProposalEdits(issueBody)
  if (!edits) return failure('No encontré un bloque ```json válido con los cambios en el campo “Cambios”.')
  if (countEdits(edits) === 0) return failure('El bloque de cambios está vacío.')

  const { faculty, career, view } = edits.base
  const filePath = resolveDatasetPath(faculty, career, view)
  if (!filePath) return failure(`La vista \`${faculty}/${career}/${view}\` no existe en el catálogo.`)

  const original = readFile(filePath)
  const dataset = JSON.parse(original) as CoursesDataset
  const { courses, skipped } = applyCurriculumEdits(dataset.courses, edits)
  if (skipped.length > 0) {
    return failure('Algunos cambios no aplican al pensum oficial actual (puede que ya se haya actualizado):', skipped)
  }

  const issues = findEditIssues(courses, dataset.courses)
  if (issues.length > 0) return failure('Los cambios dejan el pensum inconsistente:', issues.map(issue => issue.message))

  const newline = original.includes('\r\n') ? '\r\n' : '\n'
  const trailing = original.endsWith('\n') ? newline : ''
  const content = JSON.stringify({ ...dataset, courses }, null, 2).replace(/\n/g, newline) + trailing

  const relative = path.relative(path.resolve(DATA_ROOT, '..', '..'), filePath).split(path.sep).join('/')
  const lines = summarizeEdits(edits, dataset.courses).map(line => `- ${line}`).join('\n')
  return {
    ok: true,
    filePath,
    content,
    summary: `✅ **Propuesta válida** para \`${relative}\`:\n\n${lines}`,
  }
}

function main() {
  const body = process.env.ISSUE_BODY ?? ''
  const result = applyProposal(body)

  if (result.ok) writeFileSync(result.filePath, result.content)

  if (process.env.SUMMARY_PATH) writeFileSync(process.env.SUMMARY_PATH, result.summary)
  else console.log(result.summary)

  if (process.env.GITHUB_OUTPUT) {
    const file = result.ok ? path.relative(process.cwd(), result.filePath).split(path.sep).join('/') : ''
    appendFileSync(process.env.GITHUB_OUTPUT, `ok=${result.ok}\nfile=${file}\n`)
  }

  if (!result.ok) process.exitCode = 1
}

// Solo correr como script, no al importarlo desde los tests.
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main()
}
