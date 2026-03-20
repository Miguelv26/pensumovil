import type { CurriculumConfig, CurriculumRuleset } from '@/lib/types'

type CreateCurriculumConfigParams = {
  viewId: string
  storageKey: string
  ruleset?: CurriculumRuleset
}

const LEGACY_MAX_CREDITS_2025 = 21
const LEGACY_MAX_CREDITS_OLD = 25

export function resolveLegacyMaxCreditsPerSemester(storageKey: string): number {
  return storageKey.includes('2025') ? LEGACY_MAX_CREDITS_2025 : LEGACY_MAX_CREDITS_OLD
}

function resolveRuleset({ viewId, storageKey, ruleset }: CreateCurriculumConfigParams): CurriculumRuleset {
  if (ruleset) return ruleset

  // Explicit extension point: when we add 2026-2, callers can pass ruleset: 'isis-2026-2'.
  if (viewId === 'nuevo' || storageKey.includes('nuevo')) return 'isis-2025'
  if (viewId === 'antiguo' || storageKey.includes('antiguo')) return 'isis-old'
  return 'isis-old'
}

function resolveHelpPanel(ruleset: CurriculumRuleset): CurriculumConfig['helpPanel'] {
  if (ruleset === 'isis-2025') return 'isis-2025'

  // Placeholder compatibility for future rulesets until dedicated help panel is implemented.
  return 'isis-old'
}

function resolveCounterpartViewId(viewId: string): string | undefined {
  if (viewId === 'nuevo') return 'antiguo'
  if (viewId === 'antiguo') return 'nuevo'
  return undefined
}

/**
 * Minimal explicit config that mirrors current behavior.
 * It keeps legacy string-based inference as fallback.
 */
export function createCurriculumConfig({ viewId, storageKey, ruleset }: CreateCurriculumConfigParams): CurriculumConfig {
  const isNewCurriculum = viewId === 'nuevo' || storageKey.includes('nuevo')
  const isOldCurriculum = viewId === 'antiguo' || storageKey.includes('antiguo')
  const resolvedRuleset = resolveRuleset({ viewId, storageKey, ruleset })

  return {
    viewId,
    storageKey,
    ruleset: resolvedRuleset,
    isNewCurriculum,
    isOldCurriculum,
    // Preserves current behavior exactly: only 21 when key includes "2025", otherwise 25.
    maxCreditsPerSemester: resolveLegacyMaxCreditsPerSemester(storageKey),
    helpPanel: resolveHelpPanel(resolvedRuleset),
    counterpartViewId: resolveCounterpartViewId(viewId),
  }
}

/**
 * Resolves counterpart storage key (nuevo <-> antiguo), preserving current fallback behavior.
 */
export function getCounterpartStorageKey(storageKey: string, config?: CurriculumConfig): string {
  if (config?.isNewCurriculum && config.counterpartViewId) {
    return storageKey.replace('nuevo', config.counterpartViewId)
  }

  if (config?.isOldCurriculum && config.counterpartViewId) {
    return storageKey.replace('antiguo', config.counterpartViewId)
  }

  const legacyIsNew = storageKey.includes('nuevo')
  return legacyIsNew
    ? storageKey.replace('nuevo', 'antiguo')
    : storageKey.replace('antiguo', 'nuevo')
}
