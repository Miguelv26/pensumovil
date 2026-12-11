import { describe, expect, it } from 'vitest'
import { applyProposal, resolveDatasetPath } from '../apply-pensum-proposal'
import { buildProposalIssue, buildProposalIssueLink, MAX_PROPOSAL_URL_LENGTH } from '@/lib/pensumProposal'
import { createEmptyEdits, type CurriculumEdits } from '@/lib/curriculumEdits'
import type { Course } from '@/lib/types'

const OFFICIAL: Course[] = [
  { code: 'ISIS-1221', name: 'Introducción a la Programación', credits: 3, prereq: [], coreq: [], semester: 1, category: ['Programación'] },
  { code: 'ISIS-1225', name: 'Estructuras de Datos', credits: 3, prereq: ['ISIS-1221'], coreq: [], semester: 2, category: ['Programación'] },
]
const OFFICIAL_FILE = JSON.stringify({ courses: OFFICIAL }, null, 2) + '\n'
const readOfficial = () => OFFICIAL_FILE

function proposal(overrides: Partial<CurriculumEdits> = {}): CurriculumEdits {
  return { ...createEmptyEdits({ faculty: 'ingenieria', career: 'isis', view: '2026' }), ...overrides }
}

/** Cuerpo de issue tal como lo arma GitHub a partir del issue form. */
function issueBody(edits: CurriculumEdits): string {
  const issue = buildProposalIssue(edits, OFFICIAL, { careerLabel: 'ISIS', viewLabel: '2026', source: 'https://uniandes.edu.co' })
  return `### Carrera y vista\n\n${issue.carrera}\n\n### Cambios\n\n${issue.cambios}\n\n### Fuente\n\n${issue.fuente}`
}

describe('applyProposal', () => {
  it('applies a valid proposal and keeps the file format', () => {
    const result = applyProposal(issueBody(proposal({ edited: { 'ISIS-1225': { credits: 4 } } })), readOfficial)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.filePath.replace(/\\/g, '/')).toMatch(/data\/faculties\/ingenieria\/isis\/courses-isis-2026\.json$/)
    expect(JSON.parse(result.content).courses[1].credits).toBe(4)
    expect(result.content.endsWith('}\n')).toBe(true)
    expect(result.summary).toContain('ISIS-1225: créditos 3 → 4')
  })

  it('applies a course code rename to the course and its dependents', () => {
    const result = applyProposal(issueBody(proposal({ edited: { 'ISIS-1221': { code: 'ISIS-1220' } } })), readOfficial)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    const courses = JSON.parse(result.content).courses
    expect(courses.map((c: Course) => c.code)).toEqual(['ISIS-1220', 'ISIS-1225'])
    expect(courses[1].prereq).toEqual(['ISIS-1220'])
  })

  it('accepts CRLF issue bodies (GitHub stores them that way)', () => {
    const body = issueBody(proposal({ removed: ['ISIS-1225'] })).replace(/\n/g, '\r\n')
    expect(applyProposal(body, readOfficial).ok).toBe(true)
  })

  it('fails without a JSON block', () => {
    const result = applyProposal('### Cambios\n\nsolo texto', readOfficial)
    expect(result.ok).toBe(false)
    expect(result.summary).toContain('json')
  })

  it('fails when the view does not exist in the catalog', () => {
    const edits = { ...proposal({ removed: ['ISIS-1225'] }), base: { faculty: 'ingenieria', career: 'isis', view: 'no-existe' } }
    const result = applyProposal(issueBody(edits), readOfficial)
    expect(result.ok).toBe(false)
    expect(result.summary).toContain('no existe en el catálogo')
  })

  it('rejects path traversal in the base instead of reading any file', () => {
    const body = '```json\n' + JSON.stringify({ ...proposal({ removed: ['ISIS-1225'] }), base: { faculty: '..', career: '..', view: 'package' } }) + '\n```'
    let read = false
    const result = applyProposal(body, () => { read = true; return OFFICIAL_FILE })
    expect(result.ok).toBe(false)
    expect(read).toBe(false)
  })

  it('reports changes that leave the pensum inconsistent', () => {
    const result = applyProposal(issueBody(proposal({ edited: { 'ISIS-1221': { prereq: ['ISIS-1225'] } } })), readOfficial)
    expect(result.ok).toBe(false)
    expect(result.summary).toContain('ciclo')
  })

  it('reports edits to courses that are no longer in the official pensum', () => {
    const result = applyProposal(issueBody(proposal({ edited: { 'ISIS-9999': { credits: 4 } } })), readOfficial)
    expect(result.ok).toBe(false)
    expect(result.summary).toContain('ISIS-9999')
  })
})

describe('resolveDatasetPath', () => {
  it('only resolves coursemap views registered in the catalog', () => {
    expect(resolveDatasetPath('ingenieria', 'isis', '2026')).not.toBeNull()
    expect(resolveDatasetPath('ingenieria', 'isis', 'homologaciones')).toBeNull()
    expect(resolveDatasetPath('..', 'isis', '2026')).toBeNull()
  })
})

describe('buildProposalIssueLink', () => {
  it('prefills the issue form when the changes fit in the URL', () => {
    const link = buildProposalIssueLink(buildProposalIssue(proposal({ removed: ['ISIS-1225'] }), OFFICIAL, { source: 'catálogo' }))
    expect(link.needsPaste).toBe(false)
    expect(link.url).toContain('template=propuesta-pensum.yml')
    expect(new URL(link.url).searchParams.get('cambios')).toContain('```json')
  })

  it('falls back to pasting when the changes are too long', () => {
    const added = Array.from({ length: 80 }, (_, i) => ({
      code: `ISIS-${5000 + i}`, name: 'Curso con un nombre bastante largo para inflar la URL', credits: 3, prereq: [], coreq: [], semester: 5, category: [],
    }))
    const link = buildProposalIssueLink(buildProposalIssue(proposal({ added }), OFFICIAL, { source: 'catálogo' }))
    expect(link.needsPaste).toBe(true)
    expect(link.url.length).toBeLessThanOrEqual(MAX_PROPOSAL_URL_LENGTH)
    expect(new URL(link.url).searchParams.get('cambios')).toBeNull()
  })
})
