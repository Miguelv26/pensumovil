import type {
  AcademicBehaviorConfig,
  CreditCapResolutionContext,
  CreditCapPolicy,
  Course,
  CurriculumConfig,
  CurriculumReformStatus,
  CurriculumRuleset,
  CBUValidationRule,
  OptionalCoursesIdentificationConfig,
  ReverseHomologationBehaviorConfig,
} from '@/lib/types'
import { tryGetCareerRulesetConfig } from '@/lib/careerRulesetConfigRegistry'
import { resolveCatalogRuleset, resolveCounterpartView } from '@/lib/careerCatalogResolver'

type CreateCurriculumConfigParams = {
  viewId: string
  storageKey: string
  ruleset?: CurriculumRuleset
  helpPanelId?: string | null
  counterpartViewId?: string
  // NEW: Optional catalog metadata for declarative lookup. If not provided,
  // falls back to legacy magic strings (viewId === 'nuevo', etc.)
  faculty?: string
  career?: string
}

const LEGACY_MAX_CREDITS_2025 = 21
const LEGACY_MAX_CREDITS_OLD = 20
const LEGACY_MAX_CREDITS_OLD_WITH_APPROVAL = 25
const LEGACY_TOTAL_CREDITS = 134

const LEGACY_ISIS_OLD_RULESET = 'isis-old' as const
const LEGACY_ISIS_2025_RULESET = 'isis-2025' as const
const LEGACY_ISIS_2026_2_RULESET = 'isis-2026-2' as const

function isLegacyIsisRuleset(ruleset: CurriculumRuleset): boolean {
  return ruleset === LEGACY_ISIS_OLD_RULESET || ruleset === LEGACY_ISIS_2025_RULESET || ruleset === LEGACY_ISIS_2026_2_RULESET
}

// Legacy compatibility section.
// These helpers preserve old ISIS behavior when catalog metadata is missing.
function resolveLegacyRulesetFallback(viewId: string, storageKey: string): CurriculumRuleset {
  if (viewId === '2026' || storageKey.includes('2026')) return LEGACY_ISIS_2026_2_RULESET
  if (viewId === 'nuevo' || storageKey.includes('nuevo')) return LEGACY_ISIS_2025_RULESET
  if (viewId === 'antiguo' || storageKey.includes('antiguo')) return LEGACY_ISIS_OLD_RULESET
  return LEGACY_ISIS_OLD_RULESET
}

function resolveLegacyHelpPanelFallback(ruleset: CurriculumRuleset): CurriculumConfig['helpPanel'] {
  if (ruleset === LEGACY_ISIS_2025_RULESET || ruleset === LEGACY_ISIS_2026_2_RULESET) return 'isis-2025-reformed'
  if (ruleset === LEGACY_ISIS_OLD_RULESET) return 'isis-old'
  return null
}

function resolveLegacyReformStatusFallback(ruleset: CurriculumRuleset): CurriculumReformStatus {
  if (ruleset === LEGACY_ISIS_OLD_RULESET) return 'non-reformed'
  if (ruleset === LEGACY_ISIS_2025_RULESET || ruleset === LEGACY_ISIS_2026_2_RULESET) return 'reformed'
  return 'non-reformed'
}

function resolveLegacyCreditCapPolicyFallback(ruleset: CurriculumRuleset): CreditCapPolicy {
  if (ruleset === LEGACY_ISIS_OLD_RULESET || !isLegacyIsisRuleset(ruleset)) {
    return {
      kind: 'none',
      defaultMaxCreditsPerSemester: LEGACY_MAX_CREDITS_OLD,
      maxCreditsPerSemesterWithApproval: LEGACY_MAX_CREDITS_OLD_WITH_APPROVAL,
    }
  }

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
      eligibility: 'unknown',
    },
    exclusions: {
      codePrefixes: ['LENG-', 'RLEC'],
      nameIncludes: ['ingles', 'inglés', 'herramientas para la vida universitaria', 'deporte'],
      tagIncludes: ['Idiomas', 'idiomas', 'Deporte', 'deporte', 'Vida universitaria', 'vida universitaria'],
    },
  }
}

function resolveLegacyCBUValidationRuleFallback(ruleset: CurriculumRuleset): CBUValidationRule | undefined {
  if (ruleset === LEGACY_ISIS_OLD_RULESET) {
    return undefined
  }

  if (ruleset === LEGACY_ISIS_2025_RULESET) {
    return {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
    }
  }

  if (ruleset === LEGACY_ISIS_2026_2_RULESET) {
    return {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
      equivalentAreas: [
        ['Pensamiento Científico', 'Ciencia, Tecnología y Sociedad'],
      ],
    }
  }

  return undefined
}

function resolveLegacyAcademicBehaviorFallback(): AcademicBehaviorConfig {
  return {
    totalCredits: LEGACY_TOTAL_CREDITS,
    freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
    freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
    semesterCompletionIncludeCodePrefixes: ['ELEC'],
  }
}

function resolveLegacyOptionalCoursesIdentificationFallback(): OptionalCoursesIdentificationConfig {
  return {
    cleCodePrefixes: ['CLE-'],
    professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
    scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
  }
}

function resolveLegacyReverseHomologationBehaviorFallback(): ReverseHomologationBehaviorConfig {
  return {
    wildcardRules: {
      'ISIS-3XXX': {
        promptLabel: '¿Cuál Electiva Profesional deseas usar?',
        options: [
          { code: 'EP-1', name: 'Electiva Profesional 1', credits: 3 },
          { code: 'EP-2', name: 'Electiva Profesional 2', credits: 3 },
          { code: 'EP-3', name: 'Electiva Profesional 3', credits: 3 },
        ],
      },
    },
  }
}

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

  // Strict catalog-driven path: metadata must be complete.
  if (faculty && career) {
    return resolveCatalogRuleset(faculty, career, viewId) as CurriculumRuleset
  }

  // Explicit legacy-only fallback (non-catalog callers).
  return resolveLegacyRulesetFallback(viewId, storageKey)
}

function resolveHelpPanel(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CurriculumConfig['helpPanel'] {
  // Metadata/registry path (primary)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config) return config.helpPanelId ?? null

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for help panel resolution: ${ruleset}`)
  }

  return resolveLegacyHelpPanelFallback(ruleset)
}

function resolveReformStatus(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CurriculumReformStatus {
  // Metadata/registry path (primary)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.creditCapPolicy.kind === 'none') return 'non-reformed'
  if (config?.creditCapPolicy.kind === 'normative') return 'reformed'

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for reform status resolution: ${ruleset}`)
  }

  return resolveLegacyReformStatusFallback(ruleset)
}

function resolveCreditCapPolicy(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CreditCapPolicy {
  // Metadata/registry path (primary)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.creditCapPolicy) return config.creditCapPolicy

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for credit cap policy resolution: ${ruleset}`)
  }

  return resolveLegacyCreditCapPolicyFallback(ruleset)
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

function resolveCBUValidationRule(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CBUValidationRule | undefined {
  // Metadata/registry path (primary)
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config) return config.cbuValidationRule

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for CBU validation resolution: ${ruleset}`)
  }

  return resolveLegacyCBUValidationRuleFallback(ruleset)
}

function resolveAcademicBehavior(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): AcademicBehaviorConfig {
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.academicBehavior) return config.academicBehavior

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for academic behavior resolution: ${ruleset}`)
  }

  return resolveLegacyAcademicBehaviorFallback()
}

function resolveOptionalCoursesIdentification(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): OptionalCoursesIdentificationConfig {
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.optionalCoursesIdentification) return config.optionalCoursesIdentification

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for optional courses identification resolution: ${ruleset}`)
  }

  return resolveLegacyOptionalCoursesIdentificationFallback()
}

export function resolveOptionalCoursesIdentificationConfig(curriculumConfig?: CurriculumConfig): OptionalCoursesIdentificationConfig {
  return curriculumConfig?.optionalCoursesIdentification ?? resolveLegacyOptionalCoursesIdentificationFallback()
}

function resolveReverseHomologationBehavior(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): ReverseHomologationBehaviorConfig {
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.reverseHomologationBehavior) return config.reverseHomologationBehavior

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for reverse homologation behavior resolution: ${ruleset}`)
  }

  return resolveLegacyReverseHomologationBehaviorFallback()
}

export function resolveConfiguredTotalCredits(courses: Course[], curriculumConfig?: CurriculumConfig): number {
  if (curriculumConfig?.academicBehavior?.totalCredits) {
    return curriculumConfig.academicBehavior.totalCredits
  }

  // Compatibility fallback if config is unavailable.
  const computedTotal = courses.reduce((sum, course) => sum + (course.credits || 0), 0)
  return computedTotal > 0 ? computedTotal : LEGACY_TOTAL_CREDITS
}

export function getCurriculumTotalCredits(courses: Course[], curriculumConfig?: CurriculumConfig): number {
  return resolveConfiguredTotalCredits(courses, curriculumConfig)
}

export function canMoveCourseFreelyByConfig(course: Course, curriculumConfig?: CurriculumConfig): boolean {
  const behavior = curriculumConfig?.academicBehavior ?? resolveLegacyAcademicBehaviorFallback()

  if (behavior.freeMoveCodePrefixes.some(prefix => course.code.startsWith(prefix))) {
    return true
  }

  if (behavior.freeMoveCodeIncludes.some(token => course.code.includes(token))) {
    return true
  }

  return false
}

export function canCourseMoveFreely(course: Course, curriculumConfig?: CurriculumConfig): boolean {
  return canMoveCourseFreelyByConfig(course, curriculumConfig)
}

export function shouldIncludeCourseWhenMarkingSemesterComplete(course: Course, curriculumConfig?: CurriculumConfig): boolean {
  const behavior = curriculumConfig?.academicBehavior ?? resolveLegacyAcademicBehaviorFallback()

  if (!course.optionalGroup) return true

  return behavior.semesterCompletionIncludeCodePrefixes.some(prefix => course.code.startsWith(prefix))
}

export function isFlexibleCourse(course: Course, curriculumConfig?: CurriculumConfig): boolean {
  return shouldIncludeCourseWhenMarkingSemesterComplete(course, curriculumConfig)
}

export function resolveCurriculumMaxCreditsPerSemester(storageKey: string, curriculumConfig?: CurriculumConfig): number {
  return curriculumConfig?.maxCreditsPerSemester ?? resolveLegacyMaxCreditsPerSemester(storageKey)
}

/**
 * Minimal explicit config that mirrors current behavior.
 * It keeps legacy string-based inference as fallback.
 * Prefers helpPanelId from catalog (declarative) if available.
 */
export function createCurriculumConfig({ viewId, storageKey, ruleset, helpPanelId, counterpartViewId, faculty, career }: CreateCurriculumConfigParams): CurriculumConfig {
  const allowLegacyFallback = !(faculty && career)
  const resolvedRuleset = resolveRuleset({ viewId, storageKey, ruleset, counterpartViewId, faculty, career })
  const reformStatus = resolveReformStatus(resolvedRuleset, allowLegacyFallback)
  const creditCapPolicy = resolveCreditCapPolicy(resolvedRuleset, allowLegacyFallback)
  const cbuValidationRule = resolveCBUValidationRule(resolvedRuleset, allowLegacyFallback)
  const academicBehavior = resolveAcademicBehavior(resolvedRuleset, allowLegacyFallback)
  const optionalCoursesIdentification = resolveOptionalCoursesIdentification(resolvedRuleset, allowLegacyFallback)
  const reverseHomologationBehavior = resolveReverseHomologationBehavior(resolvedRuleset, allowLegacyFallback)
  // Explicitly derived from resolved ruleset; avoids fragile view/storage string inference.
  const isNewCurriculum = resolvedRuleset !== 'isis-old'
  const isOldCurriculum = resolvedRuleset === 'isis-old'

  // Explicit null means "no panel" and must not fallback to ruleset defaults.
  const resolvedHelpPanel = helpPanelId !== undefined
    ? helpPanelId
    : resolveHelpPanel(resolvedRuleset, allowLegacyFallback)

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
    academicBehavior,
    optionalCoursesIdentification,
    reverseHomologationBehavior,
    helpPanel: resolvedHelpPanel,
    counterpartViewId: counterpartViewId ?? resolveCounterpartViewIdLegacy(viewId, faculty, career),
  }
}

/**
 * Resolves counterpart storage key (nuevo <-> antiguo), preserving current fallback behavior.
 */
export function getCounterpartStorageKey(storageKey: string, config?: CurriculumConfig): string {
  if (config?.counterpartViewId && config.viewId) {
    const currentViewSuffix = `-${config.viewId}`
    if (storageKey.endsWith(currentViewSuffix)) {
      return `${storageKey.slice(0, -currentViewSuffix.length)}-${config.counterpartViewId}`
    }
  }

  // Legacy fallback for older storage key patterns/callsites.
  const legacyIsNew = storageKey.includes('nuevo')
  return legacyIsNew
    ? storageKey.replace('nuevo', 'antiguo')
    : storageKey.replace('antiguo', 'nuevo')
}
