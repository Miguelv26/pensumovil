import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import {
  getCompletedCourses,
  getOptionalChoices,
  getHomologations,
  getExtraCreditApproval,
  getNonReformedHighLoadApproval,
  importPersistedState,
  getTransitionChoices,
  saveTransitionChoices,
  getManualChecks,
  saveManualChecks,
  isRecord,
  sanitizeStringArray,
  sanitizeOptionalChoicesArray,
  sanitizeHomologationsArray,
  type OptionalCourseChoice,
  type HomologationMapping,
} from '@/lib/storage'
import { readLayout, writeStoredLayout, type StoredLayout } from '@/lib/useCourseLayout'
import { hasEdits, sanitizeCurriculumEdits, type CurriculumEdits } from '@/lib/curriculumEdits'
import { readCurriculumEdits, writeCurriculumEdits } from '@/lib/hooks/useCurriculumEdits'
import { hasTransitionChoices, sanitizeTransitionChoices, type TransitionChoices } from '@/lib/generalEducationTransition'
import { hasManualChecks, sanitizeManualChecks, type ManualChecks } from '@/lib/manualRequirements'
import {
  clearInfraTransitionChoices,
  readStoredInfraTransitionChoices,
  sanitizeInfraTransitionChoices,
  saveInfraTransitionChoices,
  type InfraTransitionChoices,
} from '@/lib/isisInfraTransition'

const PLAN_SHARE_VERSION = 1 as const
const HASH_KEY = 'plan'

// Topes defensivos: el payload viene de una URL, potencialmente armada a mano. lz-string
// comprime muy bien datos repetitivos, asi que un `encoded` corto puede descomprimirse a un JSON
// enorme — por eso se acota tanto el string codificado como el descomprimido, ademas de la
// cantidad de entradas de layout, muy por encima de cualquier plan real.
const MAX_ENCODED_LENGTH = 50_000
const MAX_DECOMPRESSED_LENGTH = 300_000
const MAX_LAYOUT_ENTRIES = 1000

export type SharedPlanPayload = {
  v: 1
  storageKey: string
  completedCourses: string[]
  optionalChoices: OptionalCourseChoice[]
  homologations: HomologationMapping[]
  extraCreditApproval?: boolean
  nonReformedHighLoadApproval?: boolean
  layout?: StoredLayout
  // Ediciones personales del pensum (opcional: los enlaces anteriores no lo traen).
  edits?: CurriculumEdits
  // Elecciones de la transicion 2026-20 (solo pensums antiguos; opcional).
  transition?: TransitionChoices
  // Requisitos marcados a mano: Prueba de Logro de Español, tipo E y Epsilon (opcional).
  manualChecks?: ManualChecks
  // Transicion DISC del pensum antiguo de Sistemas: escenario de infraestructura, curso de la caja
  // de ISIS-3302 y si ya habia visto ISIS-1404 o ISIS-3302 (opcional).
  infraTransition?: InfraTransitionChoices
}

function isStoredLayoutShape(value: unknown): value is StoredLayout {
  return (
    isRecord(value) &&
    typeof value.version === 'number' &&
    isRecord(value.byCourse) &&
    Object.keys(value.byCourse).length <= MAX_LAYOUT_ENTRIES
  )
}

/**
 * Recolecta el estado actual de un storageKey directamente desde localStorage (no desde React
 * state), para que el enlace generado refleje siempre lo ultimo persistido, sin depender de que
 * CourseMap tenga el layout completo en memoria.
 */
export function collectCurrentPlanPayload(storageKey: string): SharedPlanPayload {
  const layout = readLayout(storageKey) ?? undefined
  const edits = readCurriculumEdits(storageKey)
  const transition = getTransitionChoices(storageKey)
  const manualChecks = getManualChecks(storageKey)
  const infraTransition = readStoredInfraTransitionChoices(storageKey)

  return {
    v: PLAN_SHARE_VERSION,
    storageKey,
    completedCourses: Array.from(getCompletedCourses(storageKey)),
    optionalChoices: Array.from(getOptionalChoices(storageKey).values()),
    homologations: Array.from(getHomologations(storageKey).entries()).map(([newCourseCode, oldCourseCode]) => ({
      newCourseCode,
      oldCourseCode,
    })),
    extraCreditApproval: getExtraCreditApproval(storageKey),
    nonReformedHighLoadApproval: getNonReformedHighLoadApproval(storageKey),
    layout,
    ...(hasEdits(edits) ? { edits } : {}),
    ...(hasTransitionChoices(transition) ? { transition } : {}),
    ...(hasManualChecks(manualChecks) ? { manualChecks } : {}),
    ...(infraTransition ? { infraTransition } : {}),
  }
}

/** Escribe un payload recibido (ej. desde un enlace compartido) a localStorage. */
export function applySharedPlanPayload(payload: SharedPlanPayload): void {
  importPersistedState(payload.storageKey, {
    completedCourses: payload.completedCourses,
    optionalChoices: payload.optionalChoices,
    homologations: payload.homologations,
    extraCreditApproval: payload.extraCreditApproval,
    nonReformedHighLoadApproval: payload.nonReformedHighLoadApproval,
  })

  if (payload.layout) {
    writeStoredLayout(payload.storageKey, payload.layout)
  }

  if (payload.edits) {
    writeCurriculumEdits(payload.storageKey, payload.edits)
  }

  if (payload.transition) {
    saveTransitionChoices(payload.transition, payload.storageKey)
  }

  if (payload.manualChecks) {
    saveManualChecks(payload.manualChecks, payload.storageKey)
  }

  // El plan recibido reemplaza el avance: si no trae elecciones de la transicion DISC (enlaces
  // anteriores o de otros pensums), se borran las propias para que vuelva a salir el cuestionario.
  if (payload.infraTransition) {
    saveInfraTransitionChoices(payload.infraTransition, payload.storageKey)
  } else {
    clearInfraTransitionChoices(payload.storageKey)
  }
}

export function encodeSharedPlan(payload: SharedPlanPayload): string {
  return compressToEncodedURIComponent(JSON.stringify(payload))
}

/**
 * Decodifica un plan compartido. Devuelve null ante cualquier fallo (JSON invalido, forma
 * incorrecta, version desconocida) en vez de lanzar — el input viene de una URL, nunca confiable.
 */
export function decodeSharedPlan(encoded: string): SharedPlanPayload | null {
  if (encoded.length > MAX_ENCODED_LENGTH) return null

  try {
    const json = decompressFromEncodedURIComponent(encoded)
    if (!json) return null
    if (json.length > MAX_DECOMPRESSED_LENGTH) return null

    const parsed = JSON.parse(json) as unknown
    if (!isRecord(parsed)) return null
    if (parsed.v !== PLAN_SHARE_VERSION) return null
    if (typeof parsed.storageKey !== 'string' || !parsed.storageKey) return null

    const layout = isStoredLayoutShape(parsed.layout) ? (parsed.layout as StoredLayout) : undefined
    const edits = parsed.edits === undefined ? null : sanitizeCurriculumEdits(parsed.edits)
    const transition = parsed.transition === undefined ? null : sanitizeTransitionChoices(parsed.transition)
    const manualChecks = sanitizeManualChecks(parsed.manualChecks)
    const infraTransition = parsed.infraTransition === undefined ? null : sanitizeInfraTransitionChoices(parsed.infraTransition)

    return {
      v: PLAN_SHARE_VERSION,
      storageKey: parsed.storageKey,
      completedCourses: sanitizeStringArray(parsed.completedCourses),
      optionalChoices: sanitizeOptionalChoicesArray(parsed.optionalChoices),
      homologations: sanitizeHomologationsArray(parsed.homologations),
      extraCreditApproval: typeof parsed.extraCreditApproval === 'boolean' ? parsed.extraCreditApproval : undefined,
      nonReformedHighLoadApproval: typeof parsed.nonReformedHighLoadApproval === 'boolean' ? parsed.nonReformedHighLoadApproval : undefined,
      layout,
      ...(hasEdits(edits) ? { edits } : {}),
      ...(transition && hasTransitionChoices(transition) ? { transition } : {}),
      ...(hasManualChecks(manualChecks) ? { manualChecks } : {}),
      ...(infraTransition ? { infraTransition } : {}),
    }
  } catch {
    return null
  }
}

export function buildShareHash(payload: SharedPlanPayload): string {
  return `${HASH_KEY}=${encodeSharedPlan(payload)}`
}

export type ParsedSharedPlanFromHash =
  | { status: 'absent' }
  | { status: 'invalid' }
  | { status: 'ok'; payload: SharedPlanPayload }

/**
 * Distingue explicitamente "no hay plan compartido en el hash" (el caso normal, en casi toda
 * visita) de "hay un plan compartido pero esta corrupto" (un enlace roto), para que solo el
 * segundo caso dispare un aviso al usuario.
 */
export function parseSharedPlanFromHash(hash: string): ParsedSharedPlanFromHash {
  const withoutLeadingHash = hash.startsWith('#') ? hash.slice(1) : hash
  const params = new URLSearchParams(withoutLeadingHash)
  const encoded = params.get(HASH_KEY)

  if (!encoded) return { status: 'absent' }

  const payload = decodeSharedPlan(encoded)
  if (!payload) return { status: 'invalid' }

  return { status: 'ok', payload }
}
