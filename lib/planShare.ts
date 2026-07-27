import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import {
  getCompletedCourses,
  getOptionalChoices,
  getHomologations,
  getExtraCreditApproval,
  getNonReformedHighLoadApproval,
  importPersistedState,
  isRecord,
  sanitizeStringArray,
  sanitizeOptionalChoicesArray,
  sanitizeHomologationsArray,
  type OptionalCourseChoice,
  type HomologationMapping,
} from '@/lib/storage'
import { readLayout, writeStoredLayout, type StoredLayout } from '@/lib/useCourseLayout'

const PLAN_SHARE_VERSION = 1 as const
const HASH_KEY = 'plan'

export type SharedPlanPayload = {
  v: 1
  storageKey: string
  completedCourses: string[]
  optionalChoices: OptionalCourseChoice[]
  homologations: HomologationMapping[]
  extraCreditApproval?: boolean
  nonReformedHighLoadApproval?: boolean
  layout?: StoredLayout
}

function isStoredLayoutShape(value: unknown): value is StoredLayout {
  return isRecord(value) && typeof value.version === 'number' && isRecord(value.byCourse)
}

/**
 * Recolecta el estado actual de un storageKey directamente desde localStorage (no desde React
 * state), para que el enlace generado refleje siempre lo ultimo persistido, sin depender de que
 * CourseMap tenga el layout completo en memoria.
 */
export function collectCurrentPlanPayload(storageKey: string): SharedPlanPayload {
  const layout = readLayout(storageKey) ?? undefined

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
}

export function encodeSharedPlan(payload: SharedPlanPayload): string {
  return compressToEncodedURIComponent(JSON.stringify(payload))
}

/**
 * Decodifica un plan compartido. Devuelve null ante cualquier fallo (JSON invalido, forma
 * incorrecta, version desconocida) en vez de lanzar — el input viene de una URL, nunca confiable.
 */
export function decodeSharedPlan(encoded: string): SharedPlanPayload | null {
  try {
    const json = decompressFromEncodedURIComponent(encoded)
    if (!json) return null

    const parsed = JSON.parse(json) as unknown
    if (!isRecord(parsed)) return null
    if (parsed.v !== PLAN_SHARE_VERSION) return null
    if (typeof parsed.storageKey !== 'string' || !parsed.storageKey) return null

    const layout = isStoredLayoutShape(parsed.layout) ? (parsed.layout as StoredLayout) : undefined

    return {
      v: PLAN_SHARE_VERSION,
      storageKey: parsed.storageKey,
      completedCourses: sanitizeStringArray(parsed.completedCourses),
      optionalChoices: sanitizeOptionalChoicesArray(parsed.optionalChoices),
      homologations: sanitizeHomologationsArray(parsed.homologations),
      extraCreditApproval: typeof parsed.extraCreditApproval === 'boolean' ? parsed.extraCreditApproval : undefined,
      nonReformedHighLoadApproval: typeof parsed.nonReformedHighLoadApproval === 'boolean' ? parsed.nonReformedHighLoadApproval : undefined,
      layout,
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
