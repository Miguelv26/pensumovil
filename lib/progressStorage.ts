import { getCareerViews, getFaculties } from '@/lib/catalog'
import { mergePersistedProgress } from '@/lib/storage'

/**
 * Clave de almacenamiento del avance de una vista. Las versiones de un mismo pensum (ingreso con
 * Calculo Diferencial o con Precalculo, mismo `variantGroup` en el catalogo) comparten el avance:
 * todas usan la clave de la version con Calculo. Las demas vistas usan su propia clave.
 */
export function resolveProgressStorageKey(faculty: string, career: string, viewId: string): string {
  const views = getCareerViews(faculty, career)
  const groupOf = (view: (typeof views)[number]) => ('variantGroup' in view ? (view.variantGroup as string | undefined) : undefined)
  const view = views.find(candidate => candidate.id === viewId)
  const group = view ? groupOf(view) : undefined
  if (!group) return `${faculty}-${career}-${viewId}`

  const siblings = views.filter(candidate => groupOf(candidate) === group)
  const lead = siblings.find(candidate => !('entry' in candidate) || candidate.entry !== 'precalculo') ?? siblings[0]
  return `${faculty}-${career}-${lead.id}`
}

/** Clave propia de cada vista -> clave compartida, solo para las vistas que comparten avance. */
function getStorageKeyAliases(): Map<string, string> {
  const aliases = new Map<string, string>()
  for (const faculty of getFaculties()) {
    for (const career of faculty.careers) {
      for (const view of career.views) {
        const ownKey = `${faculty.id}-${career.id}-${view.id}`
        const sharedKey = resolveProgressStorageKey(faculty.id, career.id, view.id)
        if (ownKey !== sharedKey) aliases.set(ownKey, sharedKey)
      }
    }
  }
  return aliases
}

/** Traduce una clave antigua (por ejemplo, de un enlace compartido) a la clave compartida vigente. */
export function resolveSharedStorageKey(storageKey: string): string {
  return getStorageKeyAliases().get(storageKey) ?? storageKey
}

/** Claves propias de las versiones que ahora guardan su avance en `storageKey`. */
export function getLegacyStorageKeys(storageKey: string): string[] {
  return Array.from(getStorageKeyAliases().entries())
    .filter(([, sharedKey]) => sharedKey === storageKey)
    .map(([ownKey]) => ownKey)
}

// Datos guardados por vista fuera del estado principal (lib/storage.ts lo migra aparte).
const SIDE_KEY_PREFIXES = ['prereq-radar-transition-', 'prereq-radar-manual-requirements-', 'prereq-radar-edits-', 'prereq-radar-layout-']
const SIDE_KEY_SUFFIXES = ['-isis-infra-transition']

/**
 * Lleva a la clave compartida el avance que una version guardo con su propia clave (por ejemplo,
 * "Pensum 2026 con Precalculo" antes de compartir avance con la version con Calculo). Los
 * cursos completados se unen; en lo demas, gana lo que ya estaba en la clave compartida. Se puede
 * llamar varias veces: despues de migrar ya no quedan claves propias.
 */
export function migrateLegacyProgress(storageKey: string): void {
  if (typeof window === 'undefined') return

  for (const legacyKey of getLegacyStorageKeys(storageKey)) {
    try {
      mergePersistedProgress(legacyKey, storageKey)

      const sideKeys = [
        ...SIDE_KEY_PREFIXES.map(prefix => [`${prefix}${legacyKey}`, `${prefix}${storageKey}`]),
        ...SIDE_KEY_SUFFIXES.map(suffix => [`${legacyKey}${suffix}`, `${storageKey}${suffix}`]),
      ]
      for (const [from, to] of sideKeys) {
        const value = window.localStorage.getItem(from)
        if (value === null) continue
        if (window.localStorage.getItem(to) === null) window.localStorage.setItem(to, value)
        window.localStorage.removeItem(from)
      }
    } catch {
      // Sin almacenamiento disponible: cada version sigue con lo que tenga.
    }
  }
}
