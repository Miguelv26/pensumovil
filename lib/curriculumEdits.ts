import type { Course } from '@/lib/types'
import { findCourseReferenceIssues } from '@/lib/datasetValidation'
import { isRecord } from '@/lib/storage'

/**
 * Ediciones de pensum hechas por el estudiante. Nunca se modifica el JSON oficial: las ediciones
 * se guardan como una capa de cambios (patch) que se aplica encima del dataset oficial justo antes
 * de construir los indices del mapa (ver components/CourseMapContainer.tsx). El mismo patch es el
 * que se comparte por enlace y el que se propone al pensum oficial via issue de GitHub
 * (ver Scripts/apply-pensum-proposal.ts).
 */

export const EDITABLE_COURSE_FIELDS = ['name', 'credits', 'prereq', 'coreq', 'semester', 'description', 'category'] as const
export type EditableCourseField = (typeof EDITABLE_COURSE_FIELDS)[number]
export type EditableCourseFields = Pick<Course, EditableCourseField>

export type CurriculumEditsBase = {
  faculty: string
  career: string
  view: string
}

export type CurriculumEdits = {
  v: 1
  base: CurriculumEditsBase
  edited: Record<string, Partial<EditableCourseFields>>
  added: Course[]
  removed: string[]
}

export type AppliedCurriculumEdits = {
  courses: Course[]
  // Codigos de ediciones que no se pudieron aplicar (el curso ya no existe en el oficial, o un
  // curso agregado choca con uno oficial). Pasa si el pensum oficial cambio despues de editar.
  skipped: string[]
}

export type CurriculumEditIssue = {
  code: string
  message: string
}

// Topes defensivos: las ediciones pueden venir de un enlace compartido o de un issue de GitHub.
const MAX_EDITED_ENTRIES = 300
const MAX_ADDED_COURSES = 100
const MAX_REMOVED_CODES = 300
const MAX_REFS_PER_COURSE = 30
const MAX_CATEGORIES = 5
const MAX_NAME_LENGTH = 200
const MAX_DESCRIPTION_LENGTH = 2000
const MAX_CATEGORY_LENGTH = 80
export const MAX_COURSE_CREDITS = 20
export const MAX_COURSE_SEMESTER = 20

const COURSE_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{0,24}$/
const BASE_SEGMENT_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/

export function isValidCourseCode(code: string): boolean {
  return COURSE_CODE_PATTERN.test(code)
}

export function createEmptyEdits(base: CurriculumEditsBase): CurriculumEdits {
  return { v: 1, base, edited: {}, added: [], removed: [] }
}

export function countEdits(edits: CurriculumEdits | null | undefined): number {
  if (!edits) return 0
  return Object.keys(edits.edited).length + edits.added.length + edits.removed.length
}

export function hasEdits(edits: CurriculumEdits | null | undefined): edits is CurriculumEdits {
  return countEdits(edits) > 0
}

function sameStringList(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  const sortedA = [...a].sort()
  const sortedB = [...b].sort()
  return sortedA.every((value, index) => value === sortedB[index])
}

function normalizeCategory(value: Course['category']): string[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

export function isSameFieldValue<F extends EditableCourseField>(field: F, a: Course[F], b: Course[F]): boolean {
  if (field === 'prereq' || field === 'coreq') return sameStringList(a as string[], b as string[])
  if (field === 'category') return sameStringList(normalizeCategory(a as Course['category']), normalizeCategory(b as Course['category']))
  if (field === 'semester') return (a ?? null) === (b ?? null)
  if (field === 'description') return (a ?? '') === (b ?? '')
  return a === b
}

/**
 * Aplica las ediciones sobre el dataset oficial. Es pura e idempotente. Si no hay ediciones
 * devuelve el mismo arreglo (misma referencia) para no invalidar memos aguas abajo.
 */
export function applyCurriculumEdits(courses: Course[], edits: CurriculumEdits | null | undefined): AppliedCurriculumEdits {
  if (!hasEdits(edits)) return { courses, skipped: [] }

  const officialCodes = new Set(courses.map(course => course.code))
  const skipped: string[] = []

  const removed = new Set<string>()
  for (const code of edits.removed) {
    if (officialCodes.has(code)) removed.add(code)
    else skipped.push(code)
  }

  for (const code of Object.keys(edits.edited)) {
    if (!officialCodes.has(code) || removed.has(code)) skipped.push(code)
  }

  const result: Course[] = []
  for (const course of courses) {
    if (removed.has(course.code)) continue
    const patch = edits.edited[course.code]
    result.push(patch ? { ...course, ...patch } : course)
  }

  const presentCodes = new Set(result.map(course => course.code))
  for (const added of edits.added) {
    if (presentCodes.has(added.code)) {
      skipped.push(added.code)
      continue
    }
    presentCodes.add(added.code)
    result.push(added)
  }

  // Al eliminar un curso oficial, deja de ser prerrequisito/correquisito de los demas.
  const withoutRemovedRefs = removed.size === 0
    ? result
    : result.map(course => {
      const referencesRemoved = course.prereq.some(code => removed.has(code)) || course.coreq.some(code => removed.has(code))
      if (!referencesRemoved) return course
      return {
        ...course,
        prereq: course.prereq.filter(code => !removed.has(code)),
        coreq: course.coreq.filter(code => !removed.has(code)),
      }
    })

  return { courses: withoutRemovedRefs, skipped }
}

/** Modifica campos de un curso (oficial o agregado). Descarta los campos que vuelven al valor oficial. */
export function withCourseUpdate(
  edits: CurriculumEdits,
  officialCourses: Course[],
  code: string,
  patch: Partial<EditableCourseFields>,
): CurriculumEdits {
  const addedIndex = edits.added.findIndex(course => course.code === code)
  if (addedIndex >= 0) {
    const added = [...edits.added]
    added[addedIndex] = { ...added[addedIndex], ...patch }
    return { ...edits, added }
  }

  const official = officialCourses.find(course => course.code === code)
  if (!official) return edits

  const merged: Partial<EditableCourseFields> = { ...edits.edited[code], ...patch }
  const minimal: Partial<EditableCourseFields> = {}
  for (const field of EDITABLE_COURSE_FIELDS) {
    if (!(field in merged)) continue
    const value = merged[field]
    if (isSameFieldValue(field, value as never, official[field] as never)) continue
    ;(minimal as Record<string, unknown>)[field] = value
  }

  const edited = { ...edits.edited }
  if (Object.keys(minimal).length === 0) delete edited[code]
  else edited[code] = minimal
  return { ...edits, edited }
}

export function withAddedCourse(edits: CurriculumEdits, course: Course): CurriculumEdits {
  return { ...edits, added: [...edits.added.filter(existing => existing.code !== course.code), course] }
}

export function withRemovedCourse(edits: CurriculumEdits, officialCourses: Course[], code: string): CurriculumEdits {
  const isAdded = edits.added.some(course => course.code === code)
  if (isAdded) {
    // Un curso agregado por el estudiante se borra del todo, incluidas las referencias a el que
    // el mismo estudiante haya puesto en otros cursos.
    const stripRef = (codes: string[] | undefined) => codes?.filter(ref => ref !== code)
    const added = edits.added
      .filter(course => course.code !== code)
      .map(course => ({ ...course, prereq: stripRef(course.prereq) ?? [], coreq: stripRef(course.coreq) ?? [] }))
    let next: CurriculumEdits = { ...edits, added }
    for (const [editedCode, patch] of Object.entries(edits.edited)) {
      if (!patch.prereq?.includes(code) && !patch.coreq?.includes(code)) continue
      const refPatch: Partial<EditableCourseFields> = {}
      if (patch.prereq) refPatch.prereq = stripRef(patch.prereq)
      if (patch.coreq) refPatch.coreq = stripRef(patch.coreq)
      next = withCourseUpdate(next, officialCourses, editedCode, refPatch)
    }
    return next
  }

  if (!officialCourses.some(course => course.code === code)) return edits
  const edited = { ...edits.edited }
  delete edited[code]
  return { ...edits, edited, removed: Array.from(new Set([...edits.removed, code])) }
}

/** Devuelve un curso a su version oficial (o lo restaura si se habia eliminado). */
export function withRevertedCourse(edits: CurriculumEdits, code: string): CurriculumEdits {
  const edited = { ...edits.edited }
  delete edited[code]
  return { ...edits, edited, removed: edits.removed.filter(removedCode => removedCode !== code) }
}

/** Calcula el patch minimo que transforma `original` en `edited`. */
export function diffCourses(original: Course[], edited: Course[], base: CurriculumEditsBase): CurriculumEdits {
  const result = createEmptyEdits(base)
  const editedByCode = new Map(edited.map(course => [course.code, course]))
  const originalCodes = new Set(original.map(course => course.code))

  for (const course of original) {
    const next = editedByCode.get(course.code)
    if (!next) {
      result.removed.push(course.code)
      continue
    }
    const patch: Partial<EditableCourseFields> = {}
    for (const field of EDITABLE_COURSE_FIELDS) {
      if (!isSameFieldValue(field, course[field] as never, next[field] as never)) {
        ;(patch as Record<string, unknown>)[field] = next[field]
      }
    }
    if (Object.keys(patch).length > 0) result.edited[course.code] = patch
  }

  for (const course of edited) {
    if (!originalCodes.has(course.code)) result.added.push(course)
  }

  return result
}

function fieldIssues(course: Course): CurriculumEditIssue[] {
  const issues: CurriculumEditIssue[] = []
  if (!course.name.trim()) issues.push({ code: course.code, message: `${course.code}: el nombre no puede estar vacío.` })
  if (!Number.isFinite(course.credits) || course.credits < 0 || course.credits > MAX_COURSE_CREDITS) {
    issues.push({ code: course.code, message: `${course.code}: los créditos deben estar entre 0 y ${MAX_COURSE_CREDITS}.` })
  }
  const semester = course.semester
  if (semester !== undefined && semester !== null && (!Number.isInteger(semester) || semester < 1 || semester > MAX_COURSE_SEMESTER)) {
    issues.push({ code: course.code, message: `${course.code}: el semestre debe ser un entero entre 1 y ${MAX_COURSE_SEMESTER}.` })
  }
  if (course.prereq.includes(course.code)) issues.push({ code: course.code, message: `${course.code}: un curso no puede ser prerrequisito de sí mismo.` })
  if (course.coreq.includes(course.code)) issues.push({ code: course.code, message: `${course.code}: un curso no puede ser correquisito de sí mismo.` })
  return issues
}

const REFERENCE_ISSUE_MESSAGES = {
  'duplicate-code': (code: string) => `Ya existe un curso con el código ${code}.`,
  'missing-prereq': (code: string, ref?: string) => `${code}: el prerrequisito ${ref} no existe en el pensum.`,
  'missing-coreq': (code: string, ref?: string) => `${code}: el correquisito ${ref} no existe en el pensum.`,
  'prereq-cycle': (code: string, ref?: string) => `${code}: el prerrequisito ${ref} crea un ciclo (un curso terminaría siendo requisito de sí mismo).`,
} as const

/**
 * Problemas que las ediciones introducen. Compara contra el pensum oficial para no bloquear al
 * estudiante por problemas que ya traia el dataset original.
 */
export function findEditIssues(editedCourses: Course[], officialCourses: Course[]): CurriculumEditIssue[] {
  const issueKey = (issue: { kind: string; code: string; ref?: string }) => `${issue.kind}|${issue.code}|${issue.ref ?? ''}`
  const officialKeys = new Set(findCourseReferenceIssues(officialCourses).map(issueKey))
  const officialByCode = new Map(officialCourses.map(course => [course.code, course]))

  const issues: CurriculumEditIssue[] = []
  for (const issue of findCourseReferenceIssues(editedCourses)) {
    if (officialKeys.has(issueKey(issue))) continue
    issues.push({ code: issue.code, message: REFERENCE_ISSUE_MESSAGES[issue.kind](issue.code, issue.ref) })
  }

  for (const course of editedCourses) {
    if (officialByCode.get(course.code) === course) continue // sin cambios
    issues.push(...fieldIssues(course))
  }

  return issues
}

function formatValue(field: EditableCourseField, value: unknown): string {
  if (field === 'prereq' || field === 'coreq' || field === 'category') {
    const list = normalizeCategory(value as Course['category'])
    return list.length > 0 ? list.join(', ') : '(ninguno)'
  }
  if (field === 'semester') return value === null || value === undefined ? 'fuera del plan' : String(value)
  if (field === 'description') return value ? `"${String(value).slice(0, 80)}${String(value).length > 80 ? '…' : ''}"` : '(vacía)'
  return String(value)
}

const FIELD_LABELS: Record<EditableCourseField, string> = {
  name: 'nombre',
  credits: 'créditos',
  prereq: 'prerrequisitos',
  coreq: 'correquisitos',
  semester: 'semestre',
  description: 'descripción',
  category: 'área',
}

/** Resumen legible de las ediciones, una linea por cambio. */
export function summarizeEdits(edits: CurriculumEdits, officialCourses: Course[]): string[] {
  const officialByCode = new Map(officialCourses.map(course => [course.code, course]))
  const lines: string[] = []

  for (const [code, patch] of Object.entries(edits.edited)) {
    const official = officialByCode.get(code)
    for (const field of EDITABLE_COURSE_FIELDS) {
      if (!(field in patch)) continue
      const before = official ? formatValue(field, official[field]) : '?'
      lines.push(`${code}: ${FIELD_LABELS[field]} ${before} → ${formatValue(field, patch[field])}`)
    }
  }

  for (const course of edits.added) {
    const semester = course.semester ? `semestre ${course.semester}` : 'fuera del plan'
    lines.push(`Nuevo curso ${course.code} — ${course.name} (${course.credits} créditos, ${semester})`)
  }

  for (const code of edits.removed) {
    const name = officialByCode.get(code)?.name
    lines.push(`Eliminado ${code}${name ? ` — ${name}` : ''}`)
  }

  return lines
}

// ── Sanitizacion de entradas no confiables (enlace compartido, issue de GitHub) ───────────────

function sanitizeCodeList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const codes = value.filter((item): item is string => typeof item === 'string' && isValidCourseCode(item))
  return Array.from(new Set(codes)).slice(0, MAX_REFS_PER_COURSE)
}

function sanitizeText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null
  return value.slice(0, maxLength)
}

function sanitizeCredits(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_COURSE_CREDITS ? value : null
}

function sanitizeSemester(value: unknown): number | null | undefined {
  if (value === null) return null
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_COURSE_SEMESTER) return value
  return undefined
}

function sanitizeCategoryList(value: unknown): string[] | null {
  const list = typeof value === 'string' ? [value] : value
  if (!Array.isArray(list)) return null
  return list
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map(item => item.slice(0, MAX_CATEGORY_LENGTH))
    .slice(0, MAX_CATEGORIES)
}

function sanitizePatch(value: unknown): Partial<EditableCourseFields> | null {
  if (!isRecord(value)) return null
  const patch: Partial<EditableCourseFields> = {}

  if ('name' in value) {
    const name = sanitizeText(value.name, MAX_NAME_LENGTH)
    if (name !== null && name.trim()) patch.name = name
  }
  if ('credits' in value) {
    const credits = sanitizeCredits(value.credits)
    if (credits !== null) patch.credits = credits
  }
  if ('prereq' in value) {
    const prereq = sanitizeCodeList(value.prereq)
    if (prereq) patch.prereq = prereq
  }
  if ('coreq' in value) {
    const coreq = sanitizeCodeList(value.coreq)
    if (coreq) patch.coreq = coreq
  }
  if ('semester' in value) {
    const semester = sanitizeSemester(value.semester)
    if (semester !== undefined) patch.semester = semester
  }
  if ('description' in value) {
    const description = sanitizeText(value.description, MAX_DESCRIPTION_LENGTH)
    if (description !== null) patch.description = description
  }
  if ('category' in value) {
    const category = sanitizeCategoryList(value.category)
    if (category) patch.category = category
  }

  return Object.keys(patch).length > 0 ? patch : null
}

function sanitizeAddedCourse(value: unknown): Course | null {
  if (!isRecord(value) || typeof value.code !== 'string' || !isValidCourseCode(value.code)) return null
  const name = sanitizeText(value.name, MAX_NAME_LENGTH)
  const credits = sanitizeCredits(value.credits)
  if (!name || !name.trim() || credits === null) return null

  const course: Course = {
    code: value.code,
    name,
    credits,
    prereq: sanitizeCodeList(value.prereq) ?? [],
    coreq: sanitizeCodeList(value.coreq) ?? [],
    semester: sanitizeSemester(value.semester) ?? null,
    category: sanitizeCategoryList(value.category) ?? [],
  }
  const description = sanitizeText(value.description, MAX_DESCRIPTION_LENGTH)
  if (description) course.description = description
  return course
}

/**
 * Valida y limpia ediciones que vienen de una fuente no confiable. Devuelve null si la forma
 * general es invalida; las entradas individuales malformadas se descartan sin fallar todo.
 */
export function sanitizeCurriculumEdits(value: unknown): CurriculumEdits | null {
  if (!isRecord(value) || value.v !== 1 || !isRecord(value.base)) return null

  const { faculty, career, view } = value.base
  if (typeof faculty !== 'string' || typeof career !== 'string' || typeof view !== 'string') return null
  if (![faculty, career, view].every(segment => BASE_SEGMENT_PATTERN.test(segment))) return null

  const edits = createEmptyEdits({ faculty, career, view })

  if (isRecord(value.edited)) {
    for (const [code, rawPatch] of Object.entries(value.edited).slice(0, MAX_EDITED_ENTRIES)) {
      if (!isValidCourseCode(code)) continue
      const patch = sanitizePatch(rawPatch)
      if (patch) edits.edited[code] = patch
    }
  }

  if (Array.isArray(value.added)) {
    const seen = new Set<string>()
    for (const rawCourse of value.added.slice(0, MAX_ADDED_COURSES)) {
      const course = sanitizeAddedCourse(rawCourse)
      if (!course || seen.has(course.code)) continue
      seen.add(course.code)
      edits.added.push(course)
    }
  }

  if (Array.isArray(value.removed)) {
    edits.removed = Array.from(new Set(
      value.removed.filter((code): code is string => typeof code === 'string' && isValidCourseCode(code)),
    )).slice(0, MAX_REMOVED_CODES)
  }

  return edits
}
