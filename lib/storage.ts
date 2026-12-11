import { createEmptyTransitionChoices, hasTransitionChoices, sanitizeTransitionChoices, type TransitionChoices } from '@/lib/generalEducationTransition'
import { hasManualChecks, sanitizeManualChecks, type ManualChecks } from '@/lib/manualRequirements'

function getStorageKey(storageKey: string): string {
  return `prereq-radar-completed-courses-${storageKey}`
}

function getOptionalChoicesKey(storageKey: string): string {
  return `prereq-radar-optional-choices-${storageKey}`
}

function getVersionedStateKey(storageKey: string): string {
  return `prereq-radar-state-${storageKey}`
}

export type OptionalCourseChoice = {
  courseCode: string
  countAs: 'regular' | 'electiva-prof' | 'cle' // 'regular' significa que cuenta como su tipo original
  replacesCourse?: string // Codigo de curso que este reemplaza (ej: 'CLE-1' o 'ELEC-PROF-2')
  // Las demas casillas que llena junto con replacesCourse (el par de electivas 2+2, o el grupo de
  // CLE de 1 credito): ver replacementCredits en lib/services/optionalCoursesService.ts.
  alsoReplaces?: string[]
}

export type HomologationMapping = {
  oldCourseCode: string
  newCourseCode: string
}

export type PersistedStateV1 = {
  version: 1
  completedCourses: string[]
  optionalChoices: OptionalCourseChoice[]
  homologations: HomologationMapping[]
  extraCreditApproval?: boolean
  nonReformedHighLoadApproval?: boolean
}

const PERSISTED_STATE_VERSION = 1 as const
const VALID_OPTIONAL_COUNT_AS: OptionalCourseChoice['countAs'][] = ['regular', 'electiva-prof', 'cle']

function getHomologationsKey(storageKey: string): string {
  return `prereq-radar-homologations-${storageKey}`
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

export function sanitizeOptionalChoicesArray(value: unknown): OptionalCourseChoice[] {
  if (!Array.isArray(value)) return []

  const sanitized: OptionalCourseChoice[] = []
  for (const item of value) {
    if (!isRecord(item)) continue
    if (typeof item.courseCode !== 'string') continue
    if (!VALID_OPTIONAL_COUNT_AS.includes(item.countAs as OptionalCourseChoice['countAs'])) continue

    sanitized.push({
      courseCode: item.courseCode,
      countAs: item.countAs as OptionalCourseChoice['countAs'],
      replacesCourse: typeof item.replacesCourse === 'string' ? item.replacesCourse : undefined,
      ...(Array.isArray(item.alsoReplaces) && item.alsoReplaces.every(code => typeof code === 'string') && item.alsoReplaces.length > 0
        ? { alsoReplaces: item.alsoReplaces as string[] }
        : {}),
    })
  }

  return sanitized
}

export function sanitizeHomologationsArray(value: unknown): HomologationMapping[] {
  if (!Array.isArray(value)) return []

  const sanitized: HomologationMapping[] = []
  for (const item of value) {
    if (!isRecord(item)) continue
    if (typeof item.newCourseCode !== 'string' || typeof item.oldCourseCode !== 'string') continue
    sanitized.push({
      newCourseCode: item.newCourseCode,
      oldCourseCode: item.oldCourseCode,
    })
  }

  return sanitized
}

function parseVersionedState(raw: string | null): PersistedStateV1 | null {
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed) || parsed.version !== PERSISTED_STATE_VERSION) return null

    return {
      version: PERSISTED_STATE_VERSION,
      completedCourses: sanitizeStringArray(parsed.completedCourses),
      optionalChoices: sanitizeOptionalChoicesArray(parsed.optionalChoices),
      homologations: sanitizeHomologationsArray(parsed.homologations),
      extraCreditApproval: typeof parsed.extraCreditApproval === 'boolean' ? parsed.extraCreditApproval : undefined,
      nonReformedHighLoadApproval: typeof parsed.nonReformedHighLoadApproval === 'boolean' ? parsed.nonReformedHighLoadApproval : undefined,
    }
  } catch {
    return null
  }
}

function parseLegacyCompleted(raw: string | null): string[] {
  if (!raw) return []
  try {
    return sanitizeStringArray(JSON.parse(raw) as unknown)
  } catch {
    return []
  }
}

function parseLegacyOptionalChoices(raw: string | null): OptionalCourseChoice[] {
  if (!raw) return []
  try {
    return sanitizeOptionalChoicesArray(JSON.parse(raw) as unknown)
  } catch {
    return []
  }
}

function parseLegacyHomologations(raw: string | null): HomologationMapping[] {
  if (!raw) return []
  try {
    return sanitizeHomologationsArray(JSON.parse(raw) as unknown)
  } catch {
    return []
  }
}

function buildStateFromLegacy(storageKey: string): PersistedStateV1 {
  const completedCourses = parseLegacyCompleted(localStorage.getItem(getStorageKey(storageKey)))
  const optionalChoices = parseLegacyOptionalChoices(localStorage.getItem(getOptionalChoicesKey(storageKey)))
  const homologations = parseLegacyHomologations(localStorage.getItem(getHomologationsKey(storageKey)))

  return {
    version: PERSISTED_STATE_VERSION,
    completedCourses,
    optionalChoices,
    homologations,
    extraCreditApproval: undefined,
    nonReformedHighLoadApproval: undefined,
  }
}

function persistVersionedState(state: PersistedStateV1, storageKey: string): void {
  localStorage.setItem(getVersionedStateKey(storageKey), JSON.stringify(state))
}

function persistLegacyFromState(state: PersistedStateV1, storageKey: string): void {
  localStorage.setItem(getStorageKey(storageKey), JSON.stringify(state.completedCourses))
  localStorage.setItem(getOptionalChoicesKey(storageKey), JSON.stringify(state.optionalChoices))
  localStorage.setItem(getHomologationsKey(storageKey), JSON.stringify(state.homologations))
}

function readState(storageKey: string): PersistedStateV1 {
  const versioned = parseVersionedState(localStorage.getItem(getVersionedStateKey(storageKey)))
  if (versioned) return versioned

  const migrated = buildStateFromLegacy(storageKey)

  // Migración segura: se crea el estado versionado sin eliminar ni alterar las claves legacy.
  persistVersionedState(migrated, storageKey)
  return migrated
}

function saveState(storageKey: string, state: PersistedStateV1): void {
  persistVersionedState(state, storageKey)
  // Mantiene compatibilidad con builds/lectores legacy.
  persistLegacyFromState(state, storageKey)
}

/**
 * Importa un estado completo (ej. desde un enlace compartido) para un storageKey dado.
 * Re-sanitiza cada campo (defensa adicional contra datos no confiables) y escribe tanto la
 * clave versionada como las 3 claves legacy de una sola vez, igual que cualquier otra ruta de
 * escritura de este archivo.
 */
export function importPersistedState(storageKey: string, state: {
  completedCourses: string[]
  optionalChoices: OptionalCourseChoice[]
  homologations: HomologationMapping[]
  extraCreditApproval?: boolean
  nonReformedHighLoadApproval?: boolean
}): void {
  if (typeof window === 'undefined') return

  const sanitized: PersistedStateV1 = {
    version: PERSISTED_STATE_VERSION,
    completedCourses: sanitizeStringArray(state.completedCourses),
    optionalChoices: sanitizeOptionalChoicesArray(state.optionalChoices),
    homologations: sanitizeHomologationsArray(state.homologations),
    extraCreditApproval: typeof state.extraCreditApproval === 'boolean' ? state.extraCreditApproval : undefined,
    nonReformedHighLoadApproval: typeof state.nonReformedHighLoadApproval === 'boolean' ? state.nonReformedHighLoadApproval : undefined,
  }

  saveState(storageKey, sanitized)
}

/**
 * Mueve el avance guardado en `fromKey` a `toKey` y borra las claves de `fromKey`. Si `toKey` ya
 * tiene avance, se unen: cursos completados y homologaciones de ambos lados; en elecciones
 * optativas y aprobaciones manuales gana lo que ya estaba en `toKey`.
 */
export function mergePersistedProgress(fromKey: string, toKey: string): void {
  if (typeof window === 'undefined' || fromKey === toKey) return

  const hasFrom = [getVersionedStateKey, getStorageKey, getOptionalChoicesKey, getHomologationsKey]
    .some(keyOf => localStorage.getItem(keyOf(fromKey)) !== null)
  if (!hasFrom) return

  const from = readState(fromKey)
  const to = readState(toKey)
  const optionalByCourse = new Map(from.optionalChoices.map(choice => [choice.courseCode, choice]))
  to.optionalChoices.forEach(choice => optionalByCourse.set(choice.courseCode, choice))
  const homologationsByCourse = new Map(from.homologations.map(mapping => [mapping.newCourseCode, mapping]))
  to.homologations.forEach(mapping => homologationsByCourse.set(mapping.newCourseCode, mapping))

  saveState(toKey, {
    version: PERSISTED_STATE_VERSION,
    completedCourses: Array.from(new Set([...to.completedCourses, ...from.completedCourses])),
    optionalChoices: Array.from(optionalByCourse.values()),
    homologations: Array.from(homologationsByCourse.values()),
    extraCreditApproval: to.extraCreditApproval ?? from.extraCreditApproval,
    nonReformedHighLoadApproval: to.nonReformedHighLoadApproval ?? from.nonReformedHighLoadApproval,
  })

  for (const keyOf of [getVersionedStateKey, getStorageKey, getOptionalChoicesKey, getHomologationsKey]) {
    localStorage.removeItem(keyOf(fromKey))
  }
}

/**
 * Devuelve true si ya hay progreso REAL guardado para este storageKey (al menos un curso
 * completado, una eleccion optativa, una homologacion, o una aprobacion manual). Se usa para
 * decidir si hace falta confirmar antes de sobreescribir con un plan compartido.
 *
 * Importante: no basta con revisar si la clave versionada existe en localStorage. readState()
 * la auto-crea (vacia) la primera vez que CUALQUIER getter de este archivo se llama, como
 * migracion silenciosa desde las claves legacy — y CourseMap ya llama esos getters en su efecto
 * de montaje. Por eso se revisa el CONTENIDO del estado, no solo la presencia de la clave.
 */
export function hasExistingProgress(storageKey: string): boolean {
  if (typeof window === 'undefined') return false

  const state = readState(storageKey)
  return (
    state.completedCourses.length > 0 ||
    state.optionalChoices.length > 0 ||
    state.homologations.length > 0 ||
    state.extraCreditApproval === true ||
    state.nonReformedHighLoadApproval === true
  )
}

export function getCompletedCourses(storageKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set()
  
  try {
    const state = readState(storageKey)
    return new Set(state.completedCourses)
  } catch {
    return new Set()
  }
}

export function saveCompletedCourses(completed: Set<string>, storageKey: string): void {
  if (typeof window === 'undefined') return

  try {
    const current = readState(storageKey)
    const nextState: PersistedStateV1 = {
      ...current,
      completedCourses: Array.from(completed),
    }
    saveState(storageKey, nextState)
  } catch {
    // Ignore storage errors
  }
}

export function getOptionalChoices(storageKey: string): Map<string, OptionalCourseChoice> {
  if (typeof window === 'undefined') return new Map()
  
  try {
    const state = readState(storageKey)
    return new Map(state.optionalChoices.map(c => [c.courseCode, c]))
  } catch {
    return new Map()
  }
}

export function saveOptionalChoices(choices: Map<string, OptionalCourseChoice>, storageKey: string): void {
  if (typeof window === 'undefined') return
  
  try {
    const current = readState(storageKey)
    const nextState: PersistedStateV1 = {
      ...current,
      optionalChoices: Array.from(choices.values()),
    }
    saveState(storageKey, nextState)
  } catch {
    // Ignore storage errors
  }
}

export function toggleCourseCompletion(code: string, storageKey: string): Set<string> {
  const completed = getCompletedCourses(storageKey)
  if (completed.has(code)) {
    completed.delete(code)
    // Tambien remover de elecciones opcionales si existe
    const choices = getOptionalChoices(storageKey)
    if (choices.has(code)) {
      choices.delete(code)
      saveOptionalChoices(choices, storageKey)
    }
  } else {
    completed.add(code)
  }
  saveCompletedCourses(completed, storageKey)
  return completed
}

export function getHomologations(storageKey: string): Map<string, string> {
  if (typeof window === 'undefined') return new Map()
  
  try {
    const state = readState(storageKey)
    return new Map(state.homologations.map(m => [m.newCourseCode, m.oldCourseCode]))
  } catch {
    return new Map()
  }
}

export function saveHomologations(homologations: Map<string, string>, storageKey: string): void {
  if (typeof window === 'undefined') return
  
  try {
    const mappingsArray: HomologationMapping[] = Array.from(homologations.entries()).map(([newCode, oldCode]) => ({
      oldCourseCode: oldCode,
      newCourseCode: newCode,
    }))
    const current = readState(storageKey)
    const nextState: PersistedStateV1 = {
      ...current,
      homologations: mappingsArray,
    }
    saveState(storageKey, nextState)
  } catch {
    // Ignore storage errors
  }
}

export function addHomologation(newCourseCode: string, oldCourseCode: string, storageKey: string): void {
  const homologations = getHomologations(storageKey)
  homologations.set(newCourseCode, oldCourseCode)
  saveHomologations(homologations, storageKey)
}

export function removeHomologation(newCourseCode: string, storageKey: string): void {
  const homologations = getHomologations(storageKey)
  homologations.delete(newCourseCode)
  saveHomologations(homologations, storageKey)
}

export function getExtraCreditApproval(storageKey: string): boolean {
  if (typeof window === 'undefined') return false

  try {
    const state = readState(storageKey)
    return state.extraCreditApproval === true
  } catch {
    return false
  }
}

export function saveExtraCreditApproval(approved: boolean, storageKey: string): void {
  if (typeof window === 'undefined') return

  try {
    const current = readState(storageKey)
    const nextState: PersistedStateV1 = {
      ...current,
      extraCreditApproval: approved,
    }
    saveState(storageKey, nextState)
  } catch {
    // Ignore storage errors
  }
}

export function getNonReformedHighLoadApproval(storageKey: string): boolean {
  if (typeof window === 'undefined') return false

  try {
    const state = readState(storageKey)
    return state.nonReformedHighLoadApproval === true
  } catch {
    return false
  }
}

export function saveNonReformedHighLoadApproval(approved: boolean, storageKey: string): void {
  if (typeof window === 'undefined') return

  try {
    const current = readState(storageKey)
    const nextState: PersistedStateV1 = {
      ...current,
      nonReformedHighLoadApproval: approved,
    }
    saveState(storageKey, nextState)
  } catch {
    // Ignore storage errors
  }
}

// ── Elecciones de la transicion 2026-20 (pensums antiguos) ───────────────────────────────

function getTransitionChoicesKey(storageKey: string): string {
  return `prereq-radar-transition-${storageKey}`
}

export function getTransitionChoices(storageKey: string): TransitionChoices {
  if (typeof window === 'undefined') return createEmptyTransitionChoices()
  try {
    const raw = localStorage.getItem(getTransitionChoicesKey(storageKey))
    return sanitizeTransitionChoices(raw ? JSON.parse(raw) as unknown : null)
  } catch {
    return createEmptyTransitionChoices()
  }
}

export function saveTransitionChoices(choices: TransitionChoices, storageKey: string): void {
  if (typeof window === 'undefined') return
  try {
    if (hasTransitionChoices(choices)) localStorage.setItem(getTransitionChoicesKey(storageKey), JSON.stringify(choices))
    else localStorage.removeItem(getTransitionChoicesKey(storageKey))
  } catch {
    // Ignore storage errors
  }
}

// ── Requisitos que el estudiante marca a mano (pensums antiguos) ─────────────────────────

function getManualChecksKey(storageKey: string): string {
  return `prereq-radar-manual-requirements-${storageKey}`
}

export function getManualChecks(storageKey: string): ManualChecks {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(getManualChecksKey(storageKey))
    return sanitizeManualChecks(raw ? JSON.parse(raw) as unknown : null)
  } catch {
    return {}
  }
}

export function saveManualChecks(checks: ManualChecks, storageKey: string): void {
  if (typeof window === 'undefined') return
  try {
    if (hasManualChecks(checks)) localStorage.setItem(getManualChecksKey(storageKey), JSON.stringify(checks))
    else localStorage.removeItem(getManualChecksKey(storageKey))
  } catch {
    // Ignore storage errors
  }
}
