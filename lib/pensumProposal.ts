import { sanitizeCurriculumEdits, summarizeEdits, type CurriculumEdits } from '@/lib/curriculumEdits'
import type { Course } from '@/lib/types'

/**
 * Propuestas de cambio al pensum oficial. La pagina arma un issue de GitHub prellenado (issue
 * form `.github/ISSUE_TEMPLATE/propuesta-pensum.yml`) con las ediciones del estudiante en un
 * bloque JSON; el workflow `.github/workflows/pensum-proposal.yml` lo lee con
 * Scripts/apply-pensum-proposal.ts y abre un PR.
 */

export const PROPOSAL_REPO_URL = 'https://github.com/Miguelv26/pensumovil'
export const PROPOSAL_TEMPLATE = 'propuesta-pensum.yml'

// GitHub rechaza URLs muy largas; por encima de esto el JSON va por el portapapeles.
export const MAX_PROPOSAL_URL_LENGTH = 7000

const JSON_BLOCK_PATTERN = /```json\s*\n([\s\S]*?)\n```/

export type ProposalIssue = {
  title: string
  carrera: string
  cambios: string
  fuente: string
}

export type ProposalIssueLink = {
  url: string
  // true si el bloque de cambios no cupo en la URL y hay que pegarlo a mano.
  needsPaste: boolean
}

export function buildProposalIssue(
  edits: CurriculumEdits,
  officialCourses: Course[],
  options: { careerLabel?: string; viewLabel?: string; source: string },
): ProposalIssue {
  const { faculty, career, view } = edits.base
  const label = [options.careerLabel, options.viewLabel].filter(Boolean).join(' — ') || `${faculty}/${career}/${view}`
  const summary = summarizeEdits(edits, officialCourses).map(line => `- ${line}`).join('\n')

  return {
    title: `[Propuesta] ${label}`,
    carrera: `${label} (${faculty}/${career}/${view})`,
    cambios: `${summary}\n\n\`\`\`json\n${JSON.stringify(edits, null, 2)}\n\`\`\``,
    fuente: options.source.trim(),
  }
}

function buildUrl(fields: Record<string, string>): string {
  const params = new URLSearchParams({ template: PROPOSAL_TEMPLATE, ...fields })
  return `${PROPOSAL_REPO_URL}/issues/new?${params.toString()}`
}

export function buildProposalIssueLink(issue: ProposalIssue): ProposalIssueLink {
  const full = buildUrl({ title: issue.title, carrera: issue.carrera, fuente: issue.fuente, cambios: issue.cambios })
  if (full.length <= MAX_PROPOSAL_URL_LENGTH) return { url: full, needsPaste: false }

  return {
    url: buildUrl({ title: issue.title, carrera: issue.carrera, fuente: issue.fuente }),
    needsPaste: true,
  }
}

/** Extrae y sanitiza las ediciones del primer bloque ```json del cuerpo de un issue. */
export function extractProposalEdits(issueBody: string): CurriculumEdits | null {
  const match = JSON_BLOCK_PATTERN.exec(issueBody.replace(/\r\n/g, '\n'))
  if (!match) return null
  try {
    return sanitizeCurriculumEdits(JSON.parse(match[1]) as unknown)
  } catch {
    return null
  }
}
