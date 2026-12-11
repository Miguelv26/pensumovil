import type {
  AcademicBehaviorConfig,
  CreditCapResolutionContext,
  CreditCapPolicy,
  Course,
  CourseStatus,
  CurriculumConfig,
  CurriculumReformStatus,
  CurriculumRuleset,
  OptionalCoursesIdentificationConfig,
  ReverseHomologationBehaviorConfig,
} from '@/lib/types'
import { tryGetCareerRulesetConfig } from '@/lib/careerRulesetConfigRegistry'
import { resolveCatalogRuleset, resolveCounterpartView } from '@/lib/careerCatalogResolver'
import { resolveProgressStorageKey } from '@/lib/progressStorage'

type CreateCurriculumConfigParams = {
  viewId: string
  storageKey: string
  ruleset?: CurriculumRuleset
  helpPanelId?: string | null
  counterpartViewId?: string
  // NUEVO: metadata opcional de catalogo para resolucion declarativa.
  // Si no se provee, usa fallback legacy con strings magicos (viewId === 'nuevo', etc.)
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

// Seccion de compatibilidad legacy.
// Estos helpers preservan el comportamiento ISIS anterior cuando falta metadata de catalogo.
function resolveLegacyRulesetFallback(viewId: string, storageKey: string): CurriculumRuleset {
  if (viewId === '2026' || storageKey.includes('2026')) return LEGACY_ISIS_2026_2_RULESET
  if (viewId === '2025' || storageKey.includes('2025')) return LEGACY_ISIS_2025_RULESET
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
    const legacyStorageKey = input
    if (legacyStorageKey.includes('2025')) return LEGACY_MAX_CREDITS_2025
    if (legacyStorageKey.includes('antiguo')) return LEGACY_MAX_CREDITS_OLD
    if (legacyStorageKey.includes('2026')) return LEGACY_MAX_CREDITS_2025
    return LEGACY_MAX_CREDITS_OLD
  }

  if (input.ruleset) {
    const rulesetConfig = tryGetCareerRulesetConfig(input.ruleset)
    if (rulesetConfig) {
      if (rulesetConfig.creditCapPolicy.kind === 'none') {
        return rulesetConfig.creditCapPolicy.defaultMaxCreditsPerSemester
      }
      return rulesetConfig.creditCapPolicy.extracreditation.maxCredits
    }

    return input.ruleset === 'isis-old' ? LEGACY_MAX_CREDITS_OLD : LEGACY_MAX_CREDITS_2025
  }

  // Fallback de compatibilidad cuando aun no hay ruleset disponible.
  if (input.viewId === '2025') return LEGACY_MAX_CREDITS_2025
  if (input.viewId === 'antiguo') return LEGACY_MAX_CREDITS_OLD
  if (input.storageKey?.includes('2025')) return LEGACY_MAX_CREDITS_2025
  if (input.storageKey?.includes('antiguo')) return LEGACY_MAX_CREDITS_OLD
  return LEGACY_MAX_CREDITS_OLD
}

type ResolveConfiguredCreditCapParams = {
  curriculumConfig?: CurriculumConfig
  storageKey: string
  context: CreditCapResolutionContext
}

export function resolveConfiguredCreditCap({ curriculumConfig, storageKey, context }: ResolveConfiguredCreditCapParams): number | null {
  const policy = curriculumConfig?.creditCapPolicy

  if (!policy) {
    // Fallback temporal de compatibilidad para callers no migrados a politica explicita.
    return resolveLegacyMaxCreditsPerSemester(storageKey)
  }

  if (policy.kind === 'none') {
    // Comportamiento explicito no reformado: 20 por defecto, 25 solo con condicion de aprobacion.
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

  // Si la elegibilidad es desconocida: subir a 21 solo cuando el usuario habilita aprobacion manual.
  if (!context.hasExtraCreditApproval) {
    return base
  }

  return policy.extracreditation.maxCredits
}

export type SemesterCreditWarning = {
  load: number
  normal: number
  max: number
}

/** Texto del aviso de un semestre que pasa el tope normal. */
export function semesterCreditWarningText({ load, normal, max }: SemesterCreditWarning): string {
  return load > max
    ? `${load} créditos: supera el máximo de ${max}, incluso extracreditado.`
    : `${load} créditos: más de lo normal (${normal}). Solo es válido si estás extracreditado (máx. ${max}).`
}

export type SemesterCreditLimits = {
  // Tope sin extracreditacion (o sin aprobacion de carga alta en pensums no reformados).
  normal: number | null
  // Tope maximo posible: con extracreditacion. Es el limite duro al mover materias.
  max: number | null
}

/**
 * Topes de un semestre. Ya no hay un interruptor de "extracreditado": el limite duro es el
 * maximo con extracreditacion, y pasar el tope normal solo genera un aviso.
 */
export function resolveSemesterCreditLimits(params: ResolveConfiguredCreditCapParams): SemesterCreditLimits {
  const base = { ...params.context, hasExtraCreditApproval: false, hasNonReformedHighLoadApproval: false }
  const approved = { ...params.context, hasExtraCreditApproval: true, hasNonReformedHighLoadApproval: true }
  return {
    normal: resolveConfiguredCreditCap({ ...params, context: base }),
    max: resolveConfiguredCreditCap({ ...params, context: approved }),
  }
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

  const areas = Array.isArray(course.category)
    ? course.category
    : typeof course.category === 'string'
      ? [course.category]
      : []
  const normalizedTags = areas.map(tag => normalize(tag))
  if (policy.exclusions.tagIncludes.some(token => normalizedTags.some(tag => tag.includes(normalize(token))))) {
    return false
  }

  return true
}

function resolveRuleset({ viewId, storageKey, ruleset, faculty, career }: CreateCurriculumConfigParams): CurriculumRuleset {
  if (ruleset) return ruleset

  // Ruta estricta guiada por catalogo: la metadata debe estar completa.
  if (faculty && career) {
    return resolveCatalogRuleset(faculty, career, viewId) as CurriculumRuleset
  }

  // Fallback explicito solo-legacy (callers fuera del catalogo).
  return resolveLegacyRulesetFallback(viewId, storageKey)
}

function resolveHelpPanel(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CurriculumConfig['helpPanel'] {
  // Ruta principal por metadata/registro.
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config) return config.helpPanelId ?? null

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for help panel resolution: ${ruleset}`)
  }

  return resolveLegacyHelpPanelFallback(ruleset)
}

function resolveReformStatus(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CurriculumReformStatus {
  // Ruta principal por metadata/registro.
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.creditCapPolicy.kind === 'none') return 'non-reformed'
  if (config?.creditCapPolicy.kind === 'normative') return 'reformed'

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for reform status resolution: ${ruleset}`)
  }

  return resolveLegacyReformStatusFallback(ruleset)
}

function resolveCreditCapPolicy(ruleset: CurriculumRuleset, allowLegacyFallback: boolean): CreditCapPolicy {
  // Ruta principal por metadata/registro.
  const config = tryGetCareerRulesetConfig(ruleset)
  if (config?.creditCapPolicy) return config.creditCapPolicy

  if (!allowLegacyFallback) {
    throw new Error(`Ruleset not registered for credit cap policy resolution: ${ruleset}`)
  }

  return resolveLegacyCreditCapPolicyFallback(ruleset)
}

function resolveCounterpartViewIdLegacy(viewId: string, faculty?: string, career?: string): string | undefined {
  // Intentar resolver primero desde catalogo (enfoque declarativo).
  if (faculty && career) {
    const counterpart = resolveCounterpartView(faculty, career, viewId)
    if (counterpart !== undefined) {
      return counterpart
    }
  }

  // Fallback LEGACY cuando la metadata de contraparte no viene en catalogo/vista.
  if (viewId === '2025') return 'antiguo'
  if (viewId === 'antiguo') return '2025'
  return undefined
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

// Sin fallback legacy: si el ruleset no define areaAccents, simplemente no hay panel de áreas
// configurado (CourseMap.tsx conserva un fallback global solo para ISIS 2025/2026 por
// compatibilidad con datos existentes).
function resolveAreaAccents(ruleset: CurriculumRuleset): CurriculumConfig['areas'] {
  return tryGetCareerRulesetConfig(ruleset)?.areaAccents
}

export function resolveConfiguredTotalCredits(courses: Course[], curriculumConfig?: CurriculumConfig): number {
  if (curriculumConfig?.academicBehavior?.totalCredits) {
    return curriculumConfig.academicBehavior.totalCredits
  }

  // Fallback de compatibilidad si la configuracion no esta disponible.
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

/**
 * Los cursos que la transicion 2026-20 deja como "No necesario" no cuentan para completar un
 * semestre, ni los alternativos (Pensar, Comunicar y Colaborar frente a Escritura II): al marcar el
 * semestre completo se marcan las Escrituras.
 */
export function countsForSemesterCompletion(course: Course): boolean {
  return course.transitionStatus !== 'not-needed' && !course.excludeFromSemesterCompletion
}

/**
 * Cursos que impiden marcar un semestre como completo: se marcarian con el boton del semestre
 * pero siguen bloqueados (les faltan prerrequisitos). Igual que al hacer clic en una tarjeta,
 * un curso bloqueado solo se puede marcar si ya quedo homologado.
 */
export function findSemesterCompletionBlockers(
  semesterCourses: Course[],
  completedCourses: Set<string>,
  courseStatuses: Map<string, CourseStatus>,
  curriculumConfig?: CurriculumConfig,
  isHomologated: (code: string) => boolean = () => false,
): Course[] {
  return semesterCourses.filter(course =>
    countsForSemesterCompletion(course) &&
    shouldIncludeCourseWhenMarkingSemesterComplete(course, curriculumConfig) &&
    !completedCourses.has(course.code) &&
    (courseStatuses.get(course.code) ?? 'locked') === 'locked' &&
    !isHomologated(course.code)
  )
}

export function resolveCurriculumMaxCreditsPerSemester(storageKey: string, curriculumConfig?: CurriculumConfig): number {
  return curriculumConfig?.maxCreditsPerSemester ?? resolveLegacyMaxCreditsPerSemester(storageKey)
}

/**
 * Configuracion explicita minima que replica el comportamiento actual.
 * Mantiene inferencia legacy basada en strings como fallback.
 * Prioriza helpPanelId desde catalogo (declarativo) cuando esta disponible.
 */
export function createCurriculumConfig({ viewId, storageKey, ruleset, helpPanelId, counterpartViewId, faculty, career }: CreateCurriculumConfigParams): CurriculumConfig {
  const allowLegacyFallback = !(faculty && career)
  const resolvedRuleset = resolveRuleset({ viewId, storageKey, ruleset, counterpartViewId, faculty, career })
  const reformStatus = resolveReformStatus(resolvedRuleset, allowLegacyFallback)
  const creditCapPolicy = resolveCreditCapPolicy(resolvedRuleset, allowLegacyFallback)
  const academicBehavior = resolveAcademicBehavior(resolvedRuleset, allowLegacyFallback)
  const optionalCoursesIdentification = resolveOptionalCoursesIdentification(resolvedRuleset, allowLegacyFallback)
  const reverseHomologationBehavior = resolveReverseHomologationBehavior(resolvedRuleset, allowLegacyFallback)
  // Derivado desde reformStatus para soportar cualquier carrera/ruleset sin hardcode ISIS.
  const isNewCurriculum = reformStatus === 'reformed'
  const isOldCurriculum = reformStatus === 'non-reformed'

  // null explicito significa "sin panel" y no debe caer a defaults del ruleset.
  const resolvedHelpPanel = helpPanelId !== undefined
    ? helpPanelId
    : resolveHelpPanel(resolvedRuleset, allowLegacyFallback)

  return {
    viewId,
    storageKey,
    ruleset: resolvedRuleset,
    reformStatus,
    creditCapPolicy,
    isNewCurriculum,
    isOldCurriculum,
    // Valor de compatibilidad resuelto desde ruleset explicito.
    maxCreditsPerSemester: resolveLegacyMaxCreditsPerSemester({ ruleset: resolvedRuleset }),
    academicBehavior,
    optionalCoursesIdentification,
    reverseHomologationBehavior,
    helpPanel: resolvedHelpPanel,
    counterpartViewId: counterpartViewId ?? resolveCounterpartViewIdLegacy(viewId, faculty, career),
    areas: resolveAreaAccents(resolvedRuleset),
    ...(faculty ? { faculty } : {}),
    ...(career ? { career } : {}),
  }
}

/**
 * Resuelve la storage key de contraparte (2025 <-> antiguo), preservando el fallback actual.
 */
export function getCounterpartStorageKey(storageKey: string, config?: CurriculumConfig): string {
  // Con el catalogo a mano, la clave sale del catalogo (las versiones con Precalculo guardan su
  // avance con la clave de la version con Calculo).
  if (config?.counterpartViewId && config.faculty && config.career) {
    return resolveProgressStorageKey(config.faculty, config.career, config.counterpartViewId)
  }

  if (config?.counterpartViewId && config.viewId) {
    const currentViewSuffix = `-${config.viewId}`
    if (storageKey.endsWith(currentViewSuffix)) {
      return `${storageKey.slice(0, -currentViewSuffix.length)}-${config.counterpartViewId}`
    }
  }

  // Fallback legacy para patrones/callsites antiguos de storage key.
  const isNew = storageKey.includes('2025')
  return isNew
    ? storageKey.replace('2025', 'antiguo')
    : storageKey.replace('antiguo', '2025')
}