import type {
  CreditCapResolutionContext,
  CreditCapPolicy,
  Course,
  CurriculumConfig,
  CurriculumReformStatus,
  CurriculumRuleset,
  CBUValidationRule,
} from '@/lib/types'
import { getCareerRulesetConfig, tryGetCareerRulesetConfig } from '@/lib/careerRulesetConfigRegistry'
import { resolveCatalogView, deriveRulesetFromView, resolveCounterpartView } from '@/lib/careerCatalogResolver'

type CreateCurriculumConfigParams = {
  viewId: string
  storageKey: string
  ruleset?: CurriculumRuleset
  helpPanelId?: string
  counterpartViewId?: string
  // NEW: Optional catalog metadata for declarative lookup. If not provided,
  // falls back to legacy magic strings (viewId === 'nuevo', etc.)
  faculty?: string
  career?: string
}

const LEGACY_MAX_CREDITS_2025 = 21
const LEGACY_MAX_CREDITS_OLD = 20
const LEGACY_MAX_CREDITS_OLD_WITH_APPROVAL = 25

type ResolveLegacyMaxCreditsParams = {
  ruleset?: CurriculumRuleset
  viewId?: string
  storageKey?: string
}

export function resolveLegacyMaxCreditsPerSemester(input: string | ResolveLegacyMaxCreditsParams): number {
  if (typeof input === 'string') {
    // Temporary compatibility fallback for old callsites that only pass storageKey.
    // We intentionally avoid relying only on "2025" because canonical keys are like "...-nuevo".
    const legacyStorageKey = input
    if (legacyStorageKey.includes('nuevo')) return LEGACY_MAX_CREDITS_2025
    if (legacyStorageKey.includes('antiguo')) return LEGACY_MAX_CREDITS_OLD
    if (legacyStorageKey.includes('2026')) return LEGACY_MAX_CREDITS_2025
    return legacyStorageKey.includes('2025') ? LEGACY_MAX_CREDITS_2025 : LEGACY_MAX_CREDITS_OLD
  }

  if (input.ruleset) {
    return input.ruleset === 'isis-old' ? LEGACY_MAX_CREDITS_OLD : LEGACY_MAX_CREDITS_2025
  }

  // Compatibility fallback when ruleset is not available yet.
  if (input.viewId === 'nuevo') return LEGACY_MAX_CREDITS_2025
  if (input.viewId === 'antiguo') return LEGACY_MAX_CREDITS_OLD
  if (input.storageKey?.includes('nuevo')) return LEGACY_MAX_CREDITS_2025
  if (input.storageKey?.includes('antiguo')) return LEGACY_MAX_CREDITS_OLD
  return input.storageKey?.includes('2025') ? LEGACY_MAX_CREDITS_2025 : LEGACY_MAX_CREDITS_OLD
}

type ResolveConfiguredCreditCapParams = {
  curriculumConfig?: CurriculumConfig
  storageKey: string
  context: CreditCapResolutionContext
}

export function resolveConfiguredCreditCap({ curriculumConfig, storageKey, context }: ResolveConfiguredCreditCapParams): number | null {
  const policy = curriculumConfig?.creditCapPolicy

  if (!policy) {
    // Temporary compatibility fallback for callers not migrated to explicit policy yet.
    return resolveLegacyMaxCreditsPerSemester(storageKey)
  }

  if (policy.kind === 'none') {
    // Explicit non-reformed behavior: 20 default, 25 only with approval condition.
    return context.hasNonReformedHighLoadApproval
      ? policy.maxCreditsPerSemesterWithApproval
      : policy.defaultMaxCreditsPerSemester
  }

  const isFirst = context.enrollmentSemester <= 1
  const isSecond = context.enrollmentSemester === 2

  if (isFirst) return policy.capsByEnrollmentSemester.first
  if (isSecond) return policy.capsByEnrollmentSemester.second

  const base = policy.capsByEnrollmentSemester.thirdOrMore
  const canApplyExtracreditationBySemester = context.enrollmentSemester >= policy.extracreditation.enabledFromEnrollmentSemester

  if (!canApplyExtracreditationBySemester) {
    return base
  }

  if (policy.extracreditation.eligibility === 'not-eligible') {
    return base
  }

  if (policy.extracreditation.eligibility === 'eligible') {
    return policy.extracreditation.maxCredits
  }

  // Eligibility is unknown: only lift to 21 when user explicitly enables manual approval.
  if (!context.hasExtraCreditApproval) {
    return base
  }

  return policy.extracreditation.maxCredits
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

type ResolveCourseLoadCountingParams = {
  course: Course
  curriculumConfig?: CurriculumConfig
}

export function countsTowardConfiguredLoadLimit({ course, curriculumConfig }: ResolveCourseLoadCountingParams): boolean {
  if (typeof course.countsTowardLoadLimit === 'boolean') {
    return course.countsTowardLoadLimit
  }

  const policy = curriculumConfig?.creditCapPolicy
  if (!policy || policy.kind !== 'normative') {
    return true
  }

  const code = course.code ?? ''
  if (policy.exclusions.codePrefixes.some(prefix => code.startsWith(prefix))) {
    return false
  }

  const normalizedName = normalize(course.name ?? '')
  if (policy.exclusions.nameIncludes.some(token => normalizedName.includes(normalize(token)))) {
    return false
  }

  const tags = Array.isArray(course.tags) ? course.tags : []
  const normalizedTags = tags.map(tag => normalize(tag))
  if (policy.exclusions.tagIncludes.some(token => normalizedTags.some(tag => tag.includes(normalize(token))))) {
    return false
  }

  return true
}

function resolveRuleset({ viewId, storageKey, ruleset, faculty, career }: CreateCurriculumConfigParams): CurriculumRuleset {
  if (ruleset) return ruleset

  // NEW: Try to resolve from catalog first (declarative way)
  if (faculty && career) {
    const view = resolveCatalogView(faculty, career, viewId)
    if (view) {
      return deriveRulesetFromView(view) as CurriculumRuleset
    }
  }

  // LEGACY fallback: magic strings for callsites not using catalog metadata yet
  if (viewId === '2026' || storageKey.includes('2026')) return 'isis-2026-2'
  if (viewId === 'nuevo' || storageKey.includes('nuevo')) return 'isis-2025'
  if (viewId === 'antiguo' || storageKey.includes('antiguo')) return 'isis-old'
  return 'isis-old'
}

function resolveHelpPanel(ruleset: CurriculumRuleset): CurriculumConfig['helpPanel'] {
  // Lookup from registry (new way)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.helpPanelId) return config.helpPanelId
  
  // Fallback for legacy/unknown rulesets
  if (ruleset === 'isis-2025') return 'isis-2025-reformed'
  if (ruleset === 'isis-2026-2') return 'isis-2025-reformed'
  return 'isis-old'
}

function resolveReformStatus(ruleset: CurriculumRuleset): CurriculumReformStatus {
  // Both isis-2025 and isis-2026-2 are reformed.
  if (ruleset === 'isis-old') return 'non-reformed'
  return 'reformed'
}

function resolveCreditCapPolicy(ruleset: CurriculumRuleset): CreditCapPolicy {
  // Lookup from registry (new way)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.creditCapPolicy) return config.creditCapPolicy
  
  // Fallback for legacy/unknown rulesets
  if (ruleset === 'isis-old') {
    return {
      kind: 'none',
      defaultMaxCreditsPerSemester: LEGACY_MAX_CREDITS_OLD,
      maxCreditsPerSemesterWithApproval: LEGACY_MAX_CREDITS_OLD_WITH_APPROVAL,
    }
  }

  // isis-2025 and isis-2026-2 share the same credit cap policy (both reformed).
  return {
    kind: 'normative',
    capsByEnrollmentSemester: {
      first: 16,
      second: 18,
      thirdOrMore: 18,
    },
    extracreditation: {
      enabledFromEnrollmentSemester: 3,
      maxCredits: 21,
      // Temporary explicit default until academic average/approval is modeled in UI/state.
      eligibility: 'unknown',
    },
    exclusions: {
      codePrefixes: ['LENG-', 'RLEC'],
      nameIncludes: ['ingles', 'inglés', 'herramientas para la vida universitaria', 'deporte'],
      tagIncludes: ['Idiomas', 'idiomas', 'Deporte', 'deporte', 'Vida universitaria', 'vida universitaria'],
    },
  }
}

function resolveCounterpartViewIdLegacy(viewId: string, faculty?: string, career?: string): string | undefined {
  // NEW: Try to resolve from catalog first (declarative way)
  if (faculty && career) {
    const counterpart = resolveCounterpartView(faculty, career, viewId)
    if (counterpart !== undefined) {
      return counterpart
    }
  }

  // LEGACY fallback when counterpart metadata is not provided by the catalog/view.
  // 2026-2 is not a homologation/comparison view, so no counterpart.
  if (viewId === 'nuevo') return 'antiguo'
  if (viewId === 'antiguo') return 'nuevo'
  return undefined
}

function resolveCBUValidationRule(ruleset: CurriculumRuleset): CBUValidationRule | undefined {
  // Lookup from registry (new way)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.cbuValidationRule) return config.cbuValidationRule
  
  // Fallback for legacy/unknown rulesets
  if (ruleset === 'isis-old') {
    // No CBU validation for old curriculum
    return undefined
  }

  if (ruleset === 'isis-2025') {
    return {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
    }
  }

  if (ruleset === 'isis-2026-2') {
    return {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
      // Pensamiento Científico and CTS count as a single area
      equivalentAreas: [
        ['Pensamiento Científico', 'Ciencia, Tecnología y Sociedad'],
      ],
    }
  }

  return undefined
}

/**
 * Minimal explicit config that mirrors current behavior.
 * It keeps legacy string-based inference as fallback.
 * Prefers helpPanelId from catalog (declarative) if available.
 */
export function createCurriculumConfig({ viewId, storageKey, ruleset, helpPanelId, counterpartViewId, faculty, career }: CreateCurriculumConfigParams): CurriculumConfig {
  const resolvedRuleset = resolveRuleset({ viewId, storageKey, ruleset, counterpartViewId, faculty, career })
  const reformStatus = resolveReformStatus(resolvedRuleset)
  const creditCapPolicy = resolveCreditCapPolicy(resolvedRuleset)
  const cbuValidationRule = resolveCBUValidationRule(resolvedRuleset)
  // Explicitly derived from resolved ruleset; avoids fragile view/storage string inference.
  const isNewCurriculum = resolvedRuleset !== 'isis-old'
  const isOldCurriculum = resolvedRuleset === 'isis-old'

  // Use helpPanelId from catalog if available, otherwise derive from ruleset (fallback)
  const resolvedHelpPanel = helpPanelId ?? resolveHelpPanel(resolvedRuleset)

  return {
    viewId,
    storageKey,
    ruleset: resolvedRuleset,
    reformStatus,
    creditCapPolicy,
    cbuValidationRule,
    isNewCurriculum,
    isOldCurriculum,
    // Temporary compatibility value used by existing UI hooks.
    // Now resolved from explicit ruleset first (no fragile "includes('2025')" dependency).
    maxCreditsPerSemester: resolveLegacyMaxCreditsPerSemester({ ruleset: resolvedRuleset }),
    helpPanel: resolvedHelpPanel,
    counterpartViewId: counterpartViewId ?? resolveCounterpartViewIdLegacy(viewId, faculty, career),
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
