/**
 * Transicion de la reforma de Educacion General (2026-20) para estudiantes de pensums anteriores.
 *
 * Fuentes: infografias "Conoce la transicion" de Uniandes (casos #1-#5 y tablas 1-3), el quiz
 * oficial (TRANSITION_QUIZ_URL) y TRANSITION_OFFICIAL_URL.
 *
 * Quien inicio antes de 2026-20, para graduarse debe tener aprobado:
 *   1. Comunicacion: Escritura Universitaria I y II, o Pensar, Comunicar y Colaborar (3 cr).
 *   2. El curso comun de Colombia (version de 2 o 3 creditos).
 *   3. Al menos 5 CBU, contando el comun de Colombia.
 *   4. Al menos 12 creditos de CBU, contando el comun de Colombia.
 *   5. CBU en al menos 2 areas distintas, sin contar el comun de Colombia.
 *   6. Al menos 14 creditos entre CBU y CLE adicional: si con los CBU no llega, 1 o 2 creditos
 *      de CLE ademas del CLE del programa. Es el calculo del quiz oficial, que no depende del
 *      curso de comunicacion (la infografia lo resume como 18 creditos entre comunicacion y CBU,
 *      con los 4 de Escritura I y II).
 * Y si al iniciar 2026-20 tenia 100+ creditos aprobados, debe cumplir tipo E y Epsilon.
 *
 * Los CBU cambiaron con la reforma: hasta 2026-10 eran de 2 cr en 3 areas (CBCA Cultura, CBPC
 * Pensamiento Cientifico, CBCO Colombia); desde 2026-20 son de 3 cr en 2 areas (CBUH Culturas,
 * CBUT Ciencia, Tecnologia y Sociedad) y Colombia deja de ser area. El estudiante dice con cual
 * curso cumplio cada cupo (TransitionCbuCourseType); sin respuesta, cuenta como CBU antiguo.
 *
 * Aplica a todo ruleset con el modelo de CBU anterior ('legacy-pre-2026-2' en
 * CAREER_GENERAL_EDUCATION_COMPLIANCE): una carrera nueva con pensum antiguo queda cubierta solo
 * con registrarse con ese modelo.
 *
 * Supuesto: Pensamiento Cientifico y Ciencia, Tecnologia y Sociedad cuentan como la misma area
 * (AREA_BY_TAG). Es el lado seguro: si fueran distintas, el estudiante solo habria elegido un CBUH
 * en vez de otro CBUT.
 */

import type { Course, GeneralEducationTag } from '@/lib/types'
import type { GeneralEducationComplianceOptions } from '@/lib/generaleducationrequirements'

export const TRANSITION_OFFICIAL_URL = 'https://educaciongeneral.uniandes.edu.co/transicion-de-cbu/'
export const TRANSITION_QUIZ_URL = 'https://noestassolo.virtual.uniandes.edu.co/quiz-educacion-general'

export const TRANSITION_TERM = '2026-20'
export const TRANSITION_MIN_CBU_COUNT = 5
export const TRANSITION_MIN_CBU_CREDITS = 12
export const TRANSITION_MIN_CBU_AREAS = 2
// El quiz oficial completa 14 creditos entre CBU y CLE adicional, sin importar el curso de comunicacion.
export const TRANSITION_MIN_CBU_PLUS_CLE_CREDITS = 14
export const TRANSITION_EPSILON_CREDIT_THRESHOLD = 100
export const NEW_CBU_CREDITS = 3
export const PCC_CREDITS = 3

export const ESCRITURA_I_CODES = ['ESCR-1101']
export const ESCRITURA_II_CODES = ['ESCR-1102']
export const PCC_CODE = 'CCOM-1100'
const COLOMBIA_COMMON_PREFIXES = ['CBCC-', 'CBUC-']

export const TRANSITION_CLE_CODE = 'CLE-TRANSICION'
// Escritura II o Pensar, Comunicar y Colaborar (con solo Escritura I): se ve una, cuenta una.
const COMMUNICATION_ALTERNATIVE_GROUP = 'comunicacion'
const COMMUNICATION_OPTIONS_NOTE = 'Comunicación: cumples con Escritura I y II, o con Pensar, Comunicar y Colaborar (desde 2026-20). Si marcas Pensar, Comunicar y Colaborar, te sirve a lo mucho una Escritura.'
const PCC_OPTION_NOTE = 'No lo necesitas si cumples con Escritura I y II. Márcalo si lo viste (o lo vas a ver) en lugar de las Escrituras: desde 2026-20 reemplaza a Escritura I y II.'
const TRANSITION_NEW_CBU_CODES = ['CBU-NUEVO-1', 'CBU-NUEVO-2', 'CBU-NUEVO-3']

// Areas para la regla de 2 areas. Cultura agrupa CBCA y CBUH; ciencia agrupa Pensamiento
// Cientifico (CBPC) y Ciencia, Tecnologia y Sociedad (CBUT); Colombia solo existe en los CBU
// antiguos (CBCO).
export type TransitionCbuArea = 'colombia' | 'cultura-artes-humanidades' | 'ciencia'

export const TRANSITION_CBU_AREA_LABELS: Record<TransitionCbuArea, string> = {
  colombia: 'Colombia',
  'cultura-artes-humanidades': 'Cultura, Artes y Humanidades',
  ciencia: 'Pensamiento Científico / Ciencia, Tecnología y Sociedad',
}

// Areas que puede tener un CBU nuevo (desde 2026-20), con el nombre y prefijo nuevos.
const NEW_CBU_AREAS: TransitionCbuArea[] = ['cultura-artes-humanidades', 'ciencia']
const NEW_CBU_AREA_LABELS: Partial<Record<TransitionCbuArea, string>> = {
  'cultura-artes-humanidades': 'Culturas, Artes y Humanidades (CBUH)',
  ciencia: 'Ciencia, Tecnología y Sociedad (CBUT)',
}

const AREA_BY_TAG: Partial<Record<GeneralEducationTag, TransitionCbuArea>> = {
  'cbu-colombia': 'colombia',
  'cbu-cultura-artes-humanidades': 'cultura-artes-humanidades',
  'cbu-pensamiento-cientifico': 'ciencia',
  'cbu-ciencia-tecnologia-sociedad': 'ciencia',
}

/** Curso con el que se cumplio un cupo de CBU, por el prefijo de su codigo en el historial. */
export type TransitionCbuCourseType = 'CBCA' | 'CBPC' | 'CBCO' | 'CBUH' | 'CBUT'

export const TRANSITION_CBU_COURSE_TYPES: Record<TransitionCbuCourseType, { kind: 'antiguo' | 'nuevo'; area: TransitionCbuArea; label: string }> = {
  CBCA: { kind: 'antiguo', area: 'cultura-artes-humanidades', label: 'Cultura, Artes y Humanidades' },
  CBPC: { kind: 'antiguo', area: 'ciencia', label: 'Pensamiento Científico' },
  CBCO: { kind: 'antiguo', area: 'colombia', label: 'Colombia' },
  CBUH: { kind: 'nuevo', area: 'cultura-artes-humanidades', label: 'Culturas, Artes y Humanidades' },
  CBUT: { kind: 'nuevo', area: 'ciencia', label: 'Ciencia, Tecnología y Sociedad' },
}

const CBU_TAGS: GeneralEducationTag[] = [
  'cbu-colombia',
  'cbu-cultura-artes-humanidades',
  'cbu-pensamiento-cientifico',
  'cbu-ciencia-tecnologia-sociedad',
  'cbu-libre',
]

export type TransitionChoices = {
  // CBU (o comun de Colombia) aprobados que el estudiante vio desde 2026-20: cuentan 3 creditos.
  cbuKind: Record<string, 'antiguo' | 'nuevo'>
  // Area del curso con el que cumplio un cupo de CBU (obligatoria en los de libre eleccion).
  cbuArea: Record<string, TransitionCbuArea>
  // Vio (o esta viendo) Escritura Universitaria II en 2026-19 o 2026-20.
  escritura2026: boolean
  // Tenia 100+ creditos aprobados al iniciar 2026-20. null = no lo ha respondido.
  had100Credits: boolean | null
}

export function createEmptyTransitionChoices(): TransitionChoices {
  return { cbuKind: {}, cbuArea: {}, escritura2026: false, had100Credits: null }
}

const VALID_AREAS = Object.keys(TRANSITION_CBU_AREA_LABELS) as TransitionCbuArea[]
const MAX_CHOICE_ENTRIES = 60
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{0,24}$/

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Limpia elecciones que vienen de localStorage o de un enlace compartido (no confiables). */
export function sanitizeTransitionChoices(value: unknown): TransitionChoices {
  const choices = createEmptyTransitionChoices()
  if (!isPlainRecord(value)) return choices

  if (isPlainRecord(value.cbuKind)) {
    for (const [code, kind] of Object.entries(value.cbuKind).slice(0, MAX_CHOICE_ENTRIES)) {
      if (CODE_PATTERN.test(code) && (kind === 'antiguo' || kind === 'nuevo')) choices.cbuKind[code] = kind
    }
  }
  if (isPlainRecord(value.cbuArea)) {
    for (const [code, area] of Object.entries(value.cbuArea).slice(0, MAX_CHOICE_ENTRIES)) {
      if (CODE_PATTERN.test(code) && VALID_AREAS.includes(area as TransitionCbuArea)) choices.cbuArea[code] = area as TransitionCbuArea
    }
  }
  choices.escritura2026 = value.escritura2026 === true
  choices.had100Credits = typeof value.had100Credits === 'boolean' ? value.had100Credits : null
  return choices
}

export function hasTransitionChoices(choices: TransitionChoices): boolean {
  return Object.keys(choices.cbuKind).length > 0
    || Object.keys(choices.cbuArea).length > 0
    || choices.escritura2026
    || choices.had100Credits !== null
}

export function isTransitionApplicable(options: GeneralEducationComplianceOptions | null | undefined): boolean {
  return options?.cbuModel === 'legacy-pre-2026-2'
}

// ── Identificacion de cursos ──────────────────────────────────────────────────────────────

export type TransitionCourseRole = 'escritura-1' | 'escritura-2' | 'pcc' | 'colombia-comun' | 'cbu'

/** Codigo del curso comun de Colombia del pensum (o null si no lo hay). */
export function findColombiaCommonCode(pensumCourses: Course[]): string | null {
  const byPrefix = pensumCourses.find(course => COLOMBIA_COMMON_PREFIXES.some(prefix => course.code.startsWith(prefix)))
  if (byPrefix) return byPrefix.code
  const colombia = pensumCourses.filter(course => course.generalEducationTag === 'cbu-colombia')
  return colombia.length === 1 ? colombia[0].code : null
}

export function resolveTransitionRole(course: Course, colombiaCommonCode: string | null): TransitionCourseRole | null {
  if (ESCRITURA_I_CODES.includes(course.code)) return 'escritura-1'
  if (ESCRITURA_II_CODES.includes(course.code)) return 'escritura-2'
  if (course.code === PCC_CODE) return 'pcc'
  if (course.code === colombiaCommonCode) return 'colombia-comun'
  if (course.generalEducationTag && CBU_TAGS.includes(course.generalEducationTag)) return 'cbu'
  return null
}

export function isFreeChoiceCbu(course: Course): boolean {
  return course.generalEducationTag === 'cbu-libre'
}

// ── Evaluacion ────────────────────────────────────────────────────────────────────────────

export type TransitionRuleKey = 'communication' | 'colombia' | 'cbu-count' | 'cbu-credits' | 'cbu-areas' | 'cbu-plus-cle'

export type TransitionRule = {
  key: TransitionRuleKey
  label: string
  met: boolean
  // Progreso aprobado (para mostrar "x de y"). Comunicacion y Colombia son si/no.
  completed: number
  required: number
  detail?: string
}

export type CommunicationNeed = 'none' | 'escritura-2' | 'escritura-2-or-pcc' | 'pcc'

export type TransitionPlan = {
  communication: CommunicationNeed
  // Debe aprobar el curso comun de Colombia (en su version nueva de 3 creditos).
  needsColombia: boolean
  // CBU nuevos de 3 creditos que faltan (sin contar el comun de Colombia).
  newCbus: number
  // Cuantos de esos CBU nuevos deben ser de un area que aun no tiene.
  newAreasNeeded: number
  // Areas que ya tiene (sin contar el comun de Colombia), para sugerir las otras.
  coveredAreas: TransitionCbuArea[]
  // Creditos de CLE adicionales a los del programa para llegar a 14 con los CBU.
  extraCleCredits: number
  // Creditos de CBU por encima de 14 que quedarian (p. ej. comun de Colombia de 3 cr): pueden usarse como CLE.
  surplusCredits: number
  projectedCbuCount: number
  projectedCbuCredits: number
}

export type TransitionEvaluation = {
  rules: TransitionRule[]
  // Caso de la infografia: 4 y 5 son de comunicacion (luego se revisan los CBU con 1, 2 o 3).
  caseNumber: 1 | 2 | 3 | 4 | 5 | null
  // Caso de CBU (1, 2, 3) o null si los CBU ya cumplen.
  cbuCase: 1 | 2 | 3 | null
  plan: TransitionPlan
  approved: {
    escrituraI: boolean
    escrituraII: boolean
    pcc: boolean
    colombia: boolean
    communicationCredits: number
    cbuCount: number
    cbuCredits: number
    areas: TransitionCbuArea[]
    // CBU de libre eleccion aprobados sin area elegida (no cuentan para la regla de areas).
    cbusWithoutArea: string[]
  }
  // Tipo E y Epsilon: aplican si tenia 100+ creditos al iniciar 2026-20.
  epsilon: { applies: boolean; answered: boolean }
  complete: boolean
}

export type EvaluateTransitionParams = {
  pensumCourses: Course[]
  completedCodes: Set<string>
  choices: TransitionChoices
  // Creditos aprobados del estudiante: prellenan la respuesta de los 100 creditos.
  approvedCredits: number
}

/** Un CBU (o el comun de Colombia) aprobado es nuevo si se vio desde 2026-20 (3 creditos). */
export function isNewCbu(course: Course, choices: TransitionChoices): boolean {
  return choices.cbuKind[course.code] === 'nuevo' || TRANSITION_NEW_CBU_CODES.includes(course.code)
}

/** Creditos con los que cuenta un CBU (o el comun de Colombia) aprobado. */
export function approvedCbuCredits(course: Course, choices: TransitionChoices): number {
  return isNewCbu(course, choices) ? NEW_CBU_CREDITS : course.credits
}

export function resolveCbuArea(course: Course, choices: TransitionChoices): TransitionCbuArea | null {
  const area = choices.cbuArea[course.code] ?? (isFreeChoiceCbu(course) ? null : slotArea(course))
  // Desde 2026-20 Colombia ya no es un area de CBU: un CBU nuevo es CBUH o CBUT.
  if (area === 'colombia' && isNewCbu(course, choices)) return null
  return area
}

function slotArea(course: Course): TransitionCbuArea | null {
  return course.generalEducationTag ? AREA_BY_TAG[course.generalEducationTag] ?? null : null
}

// Area que tendria el cupo si se cumple con un CBU nuevo (null: cualquiera de las dos).
function slotNewArea(course: Course): TransitionCbuArea | null {
  const area = isFreeChoiceCbu(course) ? null : slotArea(course)
  return area && NEW_CBU_AREAS.includes(area) ? area : null
}

/** Cursos con los que se puede haber cumplido un cupo de CBU (antiguos primero). */
export function cbuCourseTypeOptions(course: Course): TransitionCbuCourseType[] {
  if (TRANSITION_NEW_CBU_CODES.includes(course.code)) return ['CBUH', 'CBUT']
  switch (course.generalEducationTag) {
    case 'cbu-cultura-artes-humanidades': return ['CBCA', 'CBUH']
    case 'cbu-pensamiento-cientifico':
    case 'cbu-ciencia-tecnologia-sociedad': return ['CBPC', 'CBUT']
    case 'cbu-colombia': return ['CBCO', 'CBUH', 'CBUT']
    default: return ['CBCA', 'CBPC', 'CBCO', 'CBUH', 'CBUT']
  }
}

/** Curso con el que el estudiante cumplio el cupo segun sus elecciones (null si falta el area). */
export function currentCbuCourseType(course: Course, choices: TransitionChoices): TransitionCbuCourseType | null {
  const kind = isNewCbu(course, choices) ? 'nuevo' : 'antiguo'
  const area = resolveCbuArea(course, choices)
  const type = (Object.keys(TRANSITION_CBU_COURSE_TYPES) as TransitionCbuCourseType[])
    .find(key => TRANSITION_CBU_COURSE_TYPES[key].kind === kind && TRANSITION_CBU_COURSE_TYPES[key].area === area)
  return type && cbuCourseTypeOptions(course).includes(type) ? type : null
}

export function withCbuKind(choices: TransitionChoices, code: string, kind: 'antiguo' | 'nuevo'): TransitionChoices {
  const cbuKind = { ...choices.cbuKind }
  if (kind === 'antiguo') delete cbuKind[code]
  else cbuKind[code] = kind
  return { ...choices, cbuKind }
}

export function withCbuCourseType(choices: TransitionChoices, code: string, type: TransitionCbuCourseType): TransitionChoices {
  const { kind, area } = TRANSITION_CBU_COURSE_TYPES[type]
  const next = withCbuKind(choices, code, kind)
  return { ...next, cbuArea: { ...next.cbuArea, [code]: area } }
}

export function evaluateReformTransition({ pensumCourses, completedCodes, choices, approvedCredits }: EvaluateTransitionParams): TransitionEvaluation {
  const colombiaCode = findColombiaCommonCode(pensumCourses)
  let escrituraI = false
  let escrituraII = false
  let pcc = false
  let colombia = false
  let communicationCredits = 0
  let cbuCount = 0
  let cbuCredits = 0
  const areas = new Set<TransitionCbuArea>()
  const cbusWithoutArea: string[] = []

  for (const course of pensumCourses) {
    if (!completedCodes.has(course.code)) continue
    const role = resolveTransitionRole(course, colombiaCode)
    if (role === 'escritura-1') { escrituraI = true; communicationCredits += course.credits }
    else if (role === 'escritura-2') { escrituraII = true; communicationCredits += course.credits }
    else if (role === 'pcc') { pcc = true; communicationCredits += course.credits }
    else if (role === 'colombia-comun') {
      colombia = true
      cbuCount += 1
      cbuCredits += approvedCbuCredits(course, choices)
    } else if (role === 'cbu') {
      cbuCount += 1
      cbuCredits += approvedCbuCredits(course, choices)
      const area = resolveCbuArea(course, choices)
      if (area) areas.add(area)
      else cbusWithoutArea.push(course.code)
    }
  }

  // 1. Comunicacion
  const communicationMet = (escrituraI && escrituraII) || pcc
  let communication: CommunicationNeed = 'none'
  if (!communicationMet) {
    if (escrituraI) communication = choices.escritura2026 ? 'escritura-2' : 'escritura-2-or-pcc'
    else communication = 'pcc'
  }

  // 2-5. CBU: cuantos CBU nuevos (3 cr) faltan para 5 cursos, 12 creditos y 2 areas.
  const needsColombia = !colombia
  let projectedCbuCount = cbuCount + (needsColombia ? 1 : 0)
  let projectedCbuCredits = cbuCredits + (needsColombia ? NEW_CBU_CREDITS : 0)
  let newCbus = 0
  while (projectedCbuCount < TRANSITION_MIN_CBU_COUNT || projectedCbuCredits < TRANSITION_MIN_CBU_CREDITS) {
    newCbus += 1
    projectedCbuCount += 1
    projectedCbuCredits += NEW_CBU_CREDITS
  }
  const newAreasNeeded = Math.max(0, TRANSITION_MIN_CBU_AREAS - areas.size)
  while (newCbus < newAreasNeeded) {
    newCbus += 1
    projectedCbuCount += 1
    projectedCbuCredits += NEW_CBU_CREDITS
  }

  // 6. 14 creditos entre CBU y CLE adicional (como el quiz: el CBU proyectado ya tiene 12 o mas,
  // asi que el CLE adicional es de 0, 1 o 2 creditos).
  const extraCleCredits = Math.max(0, TRANSITION_MIN_CBU_PLUS_CLE_CREDITS - projectedCbuCredits)
  const surplusCredits = Math.max(0, projectedCbuCredits - TRANSITION_MIN_CBU_PLUS_CLE_CREDITS)

  // El CLE adicional aprobado (el curso que agrega la capa del mapa) completa los 14.
  const approvedExtraCle = completedCodes.has(TRANSITION_CLE_CODE) ? extraCleCredits : 0
  const approvedCbuPlusCle = cbuCredits + approvedExtraCle
  const rules: TransitionRule[] = [
    {
      key: 'communication',
      label: 'Escritura I y II, o Pensar, Comunicar y Colaborar',
      met: communicationMet,
      completed: communicationMet ? 1 : 0,
      required: 1,
      detail: communicationMet
        ? undefined
        : escrituraI
          ? 'Tienes Escritura I: te falta Escritura II (solo en 2026-19 o 2026-20) o Pensar, Comunicar y Colaborar.'
          : 'Te falta Pensar, Comunicar y Colaborar (3 créditos).',
    },
    {
      key: 'colombia',
      label: 'Curso común de Colombia',
      met: colombia,
      completed: colombia ? 1 : 0,
      required: 1,
    },
    {
      key: 'cbu-count',
      label: `Al menos ${TRANSITION_MIN_CBU_COUNT} CBU (contando Colombia)`,
      met: cbuCount >= TRANSITION_MIN_CBU_COUNT,
      completed: cbuCount,
      required: TRANSITION_MIN_CBU_COUNT,
    },
    {
      key: 'cbu-credits',
      label: `Al menos ${TRANSITION_MIN_CBU_CREDITS} créditos de CBU`,
      met: cbuCredits >= TRANSITION_MIN_CBU_CREDITS,
      completed: cbuCredits,
      required: TRANSITION_MIN_CBU_CREDITS,
    },
    {
      key: 'cbu-areas',
      label: `CBU en ${TRANSITION_MIN_CBU_AREAS} áreas distintas (sin el común de Colombia)`,
      met: areas.size >= TRANSITION_MIN_CBU_AREAS,
      completed: areas.size,
      required: TRANSITION_MIN_CBU_AREAS,
      detail: cbusWithoutArea.length > 0
        ? `Elige el área de ${cbusWithoutArea.join(', ')} para contarla.`
        : undefined,
    },
    {
      key: 'cbu-plus-cle',
      label: `${TRANSITION_MIN_CBU_PLUS_CLE_CREDITS} créditos entre CBU y CLE adicional`,
      met: approvedCbuPlusCle >= TRANSITION_MIN_CBU_PLUS_CLE_CREDITS,
      completed: approvedCbuPlusCle,
      required: TRANSITION_MIN_CBU_PLUS_CLE_CREDITS,
      detail: extraCleCredits > 0
        ? `Con los CBU que te faltan llegarías a ${projectedCbuCredits}: necesitas ${extraCleCredits} crédito${extraCleCredits === 1 ? '' : 's'} de CLE adicional${extraCleCredits === 1 ? '' : 'es'}.`
        : undefined,
    },
  ]

  const cbuRulesMet = colombia && rules.slice(2, 5).every(rule => rule.met)
  let cbuCase: 1 | 2 | 3 | null = null
  if (!colombia) cbuCase = 2
  else if (!cbuRulesMet) cbuCase = cbuCount >= TRANSITION_MIN_CBU_COUNT ? 3 : 1

  let caseNumber: TransitionEvaluation['caseNumber'] = cbuCase
  if (!communicationMet) caseNumber = escrituraI ? 4 : 5

  const answered = typeof choices.had100Credits === 'boolean'
  const epsilonApplies = answered ? Boolean(choices.had100Credits) : approvedCredits >= TRANSITION_EPSILON_CREDIT_THRESHOLD

  return {
    rules,
    caseNumber,
    cbuCase,
    plan: {
      communication,
      needsColombia,
      newCbus,
      newAreasNeeded,
      coveredAreas: Array.from(areas),
      extraCleCredits,
      surplusCredits,
      projectedCbuCount,
      projectedCbuCredits,
    },
    approved: {
      escrituraI,
      escrituraII,
      pcc,
      colombia,
      communicationCredits,
      cbuCount,
      cbuCredits,
      areas: Array.from(areas),
      cbusWithoutArea,
    },
    epsilon: { applies: epsilonApplies, answered },
    complete: rules.every(rule => rule.met),
  }
}

// Areas que un CBU nuevo puede sumar (Colombia ya no es area desde 2026-20).
function missingNewCbuAreas(plan: TransitionPlan): TransitionCbuArea[] {
  return NEW_CBU_AREAS.filter(area => !plan.coveredAreas.includes(area))
}

function missingNewCbuAreaLabels(plan: TransitionPlan): string[] {
  return missingNewCbuAreas(plan).map(area => NEW_CBU_AREA_LABELS[area] ?? TRANSITION_CBU_AREA_LABELS[area])
}

/** Pasos pendientes en lenguaje del estudiante, en el orden de la infografia. */
export function describeTransitionSteps(evaluation: TransitionEvaluation): string[] {
  const { plan } = evaluation
  const steps: string[] = []
  if (plan.communication === 'escritura-2-or-pcc') {
    steps.push('Aprobar Escritura Universitaria II (solo en 2026-19 o 2026-20) o Pensar, Comunicar y Colaborar (3 créditos).')
  } else if (plan.communication === 'escritura-2') {
    steps.push('Aprobar Escritura Universitaria II este semestre (2026-20).')
  } else if (plan.communication === 'pcc') {
    steps.push('Aprobar Pensar, Comunicar y Colaborar (3 créditos).')
  }
  if (plan.needsColombia) steps.push('Aprobar el curso común de Colombia: CBCC-1177 (2 créditos) en 2026-19 o 2026-20 más 1 crédito de CLE adicional, o el nuevo de 3 créditos desde 2027-10.')
  if (plan.newCbus > 0) {
    const missingAreas = missingNewCbuAreaLabels(plan)
    const areaNote = plan.newAreasNeeded === 0
      ? ''
      : plan.newAreasNeeded === 1
        ? ` (uno en un área que aún no tienes: ${missingAreas.join(' o ')})`
        : ` (uno en cada área que aún no tienes: ${missingAreas.join(' y ')})`
    steps.push(`Aprobar ${plan.newCbus} CBU nuevo${plan.newCbus === 1 ? '' : 's'} de 3 créditos${areaNote}.`)
  }
  if (plan.extraCleCredits > 0) {
    steps.push(`Aprobar ${plan.extraCleCredits} crédito${plan.extraCleCredits === 1 ? '' : 's'} de CLE adicional${plan.extraCleCredits === 1 ? '' : 'es'}, además de los CLE de tu programa.`)
  }
  if (plan.surplusCredits > 0 && plan.extraCleCredits === 0) {
    steps.push(`Te sobrarían ${plan.surplusCredits} crédito${plan.surplusCredits === 1 ? '' : 's'} de CBU que puedes usar como CLE.`)
  }
  return steps
}

// ── Capa del mapa (pensums antiguos) ──────────────────────────────────────────────────────

/**
 * Codigos que la capa puede agregar o quitar segun el plan. useCourseLayout los conserva en el
 * layout guardado aunque en un momento no esten, para no perder donde los ubico el estudiante.
 */
export const TRANSITION_VIRTUAL_CODES = [PCC_CODE, TRANSITION_CLE_CODE, ...TRANSITION_NEW_CBU_CODES]

const NEW_CBU_AREA_NAMES: Partial<Record<TransitionCbuArea, string>> = {
  'cultura-artes-humanidades': 'Culturas, Artes y Humanidades',
  ciencia: 'Ciencia, Tecnología y Sociedad',
}

// Nombre de un CBU pendiente que pasa a CBU nuevo: con el area que debe tener, o la de su cupo
// (Pensamiento Cientifico pasa a ser Ciencia, Tecnologia y Sociedad). Un cupo de Colombia (CBCO)
// pasa a libre eleccion, porque desde 2026-20 Colombia ya no es area de CBU.
function newCbuName(course: Course, area: TransitionCbuArea | null, isVirtual: boolean): string {
  const target = area ?? slotNewArea(course)
  const name = target ? NEW_CBU_AREA_NAMES[target] : undefined
  if (name) return `CBU nuevo: ${name} (3 cr)`
  return isVirtual ? course.name : 'CBU nuevo de libre elección (3 cr)'
}

const virtualCourse = (code: string, name: string, credits: number, tag: GeneralEducationTag, semester: number | null, description: string): Course => ({
  code, name, credits, prereq: [], coreq: [], semester, category: ['Educación General'], generalEducationTag: tag, description,
})

/**
 * Pensum con los cursos que la transicion puede necesitar (Pensar, Comunicar y Colaborar y CBU
 * nuevos extra). La evaluacion usa esta lista para reconocer esos cursos cuando el estudiante los
 * aprueba; la capa solo los muestra si hacen falta o si ya estan aprobados.
 */
export function withTransitionCandidates(pensumCourses: Course[]): Course[] {
  const codes = new Set(pensumCourses.map(course => course.code))
  const escritura = pensumCourses.find(course => ESCRITURA_II_CODES.includes(course.code)) ?? pensumCourses.find(course => ESCRITURA_I_CODES.includes(course.code))
  const lastCbuSemester = Math.max(1, ...pensumCourses
    .filter(course => course.generalEducationTag && CBU_TAGS.includes(course.generalEducationTag) && typeof course.semester === 'number')
    .map(course => course.semester as number))

  const candidates: Course[] = []
  if (!codes.has(PCC_CODE)) {
    candidates.push(virtualCourse(
      PCC_CODE, 'Pensar, Comunicar y Colaborar', PCC_CREDITS, 'espanol-escritura', escritura?.semester ?? 1,
      'Curso de comunicación desde 2026-20. En la transición reemplaza a Escritura Universitaria I y II.',
    ))
  }
  TRANSITION_NEW_CBU_CODES.forEach((code, index) => {
    if (codes.has(code)) return
    candidates.push(virtualCourse(
      code, `CBU nuevo ${index + 1} (3 cr)`, NEW_CBU_CREDITS, 'cbu-libre', lastCbuSemester,
      'CBU nuevo de 3 créditos que agrega la transición 2026-20 porque los CBU del pensum no alcanzan.',
    ))
  })
  return [...pensumCourses, ...candidates]
}

/**
 * Ajusta el pensum antiguo al plan de la transicion:
 *   - CBU aprobados: 2 cr (o 3 si el estudiante lo vio desde 2026-20).
 *   - CBU pendientes: los que hacen falta pasan a CBU nuevos de 3 cr; los demas quedan
 *     "No necesario" (0 cr). No se quitan, para no perder su lugar en el layout.
 *   - Escritura pendiente: si toca Pensar, Comunicar y Colaborar, queda "No necesario", se agrega
 *     CCOM-1100 y los prerrequisitos que la pedian pasan a CCOM-1100.
 *   - CLE adicional: un curso con los creditos que falten para llegar a 14 con los CBU.
 * `candidatesPensum` es el resultado de withTransitionCandidates (el mismo que se evaluo).
 */
export function applyReformTransitionLayer(
  candidatesPensum: Course[],
  evaluation: TransitionEvaluation,
  completedCodes: Set<string>,
  choices: TransitionChoices,
): Course[] {
  const { plan } = evaluation
  const colombiaCode = findColombiaCommonCode(candidatesPensum)
  const virtualCodes = new Set(TRANSITION_VIRTUAL_CODES)

  // CBU pendientes en orden de semestre: los del pensum primero, los virtuales al final.
  const order = new Map(candidatesPensum.map((course, index) => [course.code, index]))
  const pendingCbus = candidatesPensum
    .filter(course => !completedCodes.has(course.code) && resolveTransitionRole(course, colombiaCode) === 'cbu')
    .sort((a, b) => {
      const virtualDiff = Number(virtualCodes.has(a.code)) - Number(virtualCodes.has(b.code))
      if (virtualDiff !== 0) return virtualDiff
      const semesterDiff = (a.semester ?? 99) - (b.semester ?? 99)
      return semesterDiff !== 0 ? semesterDiff : (order.get(a.code) ?? 0) - (order.get(b.code) ?? 0)
    })

  // Si faltan areas, primero se usan los cupos cuya area falta (un cupo de Cultura o de Ciencia);
  // el resto de CBU nuevos sale de los primeros cupos pendientes.
  const missingAreas = missingNewCbuAreas(plan)
  const openingCbus: Course[] = []
  for (const course of pendingCbus) {
    if (openingCbus.length >= plan.newAreasNeeded) break
    const area = slotNewArea(course)
    if (area && missingAreas.includes(area) && !openingCbus.some(opening => slotNewArea(opening) === area)) openingCbus.push(course)
  }
  const kept = [...openingCbus, ...pendingCbus.filter(course => !openingCbus.includes(course))].slice(0, plan.newCbus)
  const keptCbus = new Set(kept.map(course => course.code))

  // Las areas que aun faltan van a cupos sin area propia (libre eleccion, Colombia, virtuales). Si
  // hay que cubrirlas todas, cada cupo recibe una; si basta una de dos, el cupo dice "A o B".
  const openedAreas = new Set(openingCbus.map(course => slotNewArea(course)))
  const remainingAreas = missingAreas.filter(area => !openedAreas.has(area))
  const remainingNeeded = Math.max(0, plan.newAreasNeeded - openingCbus.length)
  const flexibleCbus = kept
    .filter(course => !openingCbus.includes(course))
    .sort((a, b) => Number(slotNewArea(a) !== null) - Number(slotNewArea(b) !== null))
    .slice(0, remainingNeeded)
  const assignedArea = new Map<string, TransitionCbuArea>()
  const openChoiceCbus = new Set<string>()
  flexibleCbus.forEach((course, index) => {
    if (remainingAreas.length <= remainingNeeded && remainingAreas[index]) assignedArea.set(course.code, remainingAreas[index])
    else openChoiceCbus.add(course.code)
  })
  const openChoiceLabels = remainingAreas.map(area => NEW_CBU_AREA_LABELS[area] ?? TRANSITION_CBU_AREA_LABELS[area])

  // Comunicacion: Escritura I y II, o Pensar, Comunicar y Colaborar (PCC). Segun lo marcado:
  //   nada marcado      -> Escrituras normales; PCC "No necesario" (se puede marcar)
  //   solo Escritura I  -> Escritura II y PCC normales: cualquiera de las dos completa (si dijo que
  //                        ve Escritura II en 2026-19/20, PCC queda "No necesario")
  //   Escritura II      -> PCC "No necesario"
  //   PCC               -> las Escrituras pendientes "No necesario" (a lo mucho una aprobada)
  const { escrituraI, escrituraII, pcc } = evaluation.approved
  const usesPcc = pcc
  const pccStatus: 'approved' | 'option' | 'not-needed' = pcc
    ? 'approved'
    : escrituraI && !escrituraII && !choices.escritura2026 ? 'option' : 'not-needed'
  const replacedEscritura = new Set<string>()

  const result: Course[] = []
  for (const course of candidatesPensum) {
    const completed = completedCodes.has(course.code)
    const role = resolveTransitionRole(course, colombiaCode)
    const isVirtual = virtualCodes.has(course.code)

    if (role === 'cbu' || role === 'colombia-comun') {
      if (completed) {
        result.push({
          ...course,
          credits: approvedCbuCredits(course, choices),
          transitionStatus: isNewCbu(course, choices) ? 'approved-new' : 'approved-old',
        })
        continue
      }
      if (role === 'colombia-comun') {
        result.push({
          ...course,
          name: 'Colombia: espacio, tiempo, diferencia (3 cr)',
          credits: NEW_CBU_CREDITS,
          transitionStatus: 'planned-new',
          transitionNote: 'En 2026-19 o 2026-20 aún puedes ver CBCC-1177 (2 cr) más 1 crédito de CLE adicional; desde 2027-10 está el nuevo de 3 créditos.',
        })
        continue
      }
      if (keptCbus.has(course.code)) {
        const area = assignedArea.get(course.code) ?? null
        let transitionNote = 'Desde 2026-20 los CBU son de 3 créditos.'
        if (area) transitionNote = `Debe ser de ${NEW_CBU_AREA_LABELS[area]}, un área que aún no tienes.`
        else if (openChoiceCbus.has(course.code)) transitionNote = `Debe ser de un área que aún no tienes: ${openChoiceLabels.join(' o ')}.`
        else if (openingCbus.includes(course)) transitionNote = 'Con este CBU sumas un área que aún no tienes.'
        result.push({
          ...course,
          name: newCbuName(course, area, isVirtual),
          credits: NEW_CBU_CREDITS,
          transitionStatus: isVirtual ? 'added' : 'planned-new',
          transitionNote,
        })
        continue
      }
      if (isVirtual) continue
      result.push({
        ...course,
        credits: 0,
        transitionStatus: 'not-needed',
        transitionNote: 'Con la transición 2026-20 ya no necesitas este CBU.',
      })
      continue
    }

    if (role === 'escritura-1' || role === 'escritura-2') {
      if (!completed && usesPcc) {
        replacedEscritura.add(course.code)
        result.push({
          ...course,
          credits: 0,
          transitionStatus: 'not-needed',
          transitionNote: 'Desde 2026-20 se cumple con Pensar, Comunicar y Colaborar.',
        })
        continue
      }
      if (!completed && role === 'escritura-2' && escrituraI && choices.escritura2026) {
        result.push({ ...course, transitionNote: 'Solo se puede ver en 2026-19 o 2026-20.' })
        continue
      }
      if (!completed && role === 'escritura-2' && pccStatus === 'option') {
        result.push({
          ...course,
          alternativeGroup: COMMUNICATION_ALTERNATIVE_GROUP,
          transitionNote: 'Con Escritura I, completas con Escritura II (solo en 2026-19 o 2026-20) o con Pensar, Comunicar y Colaborar.',
        })
        continue
      }
      result.push(completed ? course : { ...course, transitionNote: COMMUNICATION_OPTIONS_NOTE })
      continue
    }

    if (role === 'pcc' && isVirtual) {
      if (pccStatus === 'not-needed') {
        result.push({ ...course, credits: 0, transitionStatus: 'not-needed', transitionNote: PCC_OPTION_NOTE })
      } else if (pccStatus === 'option') {
        result.push({
          ...course,
          transitionStatus: 'added',
          excludeFromSemesterCompletion: true,
          alternativeGroup: COMMUNICATION_ALTERNATIVE_GROUP,
          transitionNote: 'Con Escritura I, completas con Pensar, Comunicar y Colaborar o con Escritura II (solo en 2026-19 o 2026-20).',
        })
      } else {
        result.push({ ...course, transitionStatus: 'added' })
      }
      continue
    }

    result.push(course)
  }

  if (plan.extraCleCredits > 0 || completedCodes.has(TRANSITION_CLE_CODE)) {
    const lastSemester = Math.max(1, ...candidatesPensum.map(course => course.semester ?? 0))
    result.push({
      ...virtualCourse(
        TRANSITION_CLE_CODE,
        'CLE adicional (transición)',
        Math.max(plan.extraCleCredits, 1),
        'cle',
        lastSemester,
        'Créditos de CLE que pide la transición 2026-20 para llegar a 14 entre CBU y CLE adicional, además del CLE de tu programa.',
      ),
      transitionStatus: 'added',
    })
  }

  if (replacedEscritura.size === 0) return result
  // Los prerrequisitos que pedian una Escritura reemplazada pasan a Pensar, Comunicar y Colaborar.
  const remap = (codes: string[]) => Array.from(new Set(codes.map(code => (replacedEscritura.has(code) ? PCC_CODE : code))))
  return result.map(course => {
    if (course.code === PCC_CODE || replacedEscritura.has(course.code)) return course
    if (!course.prereq.some(code => replacedEscritura.has(code)) && !course.coreq.some(code => replacedEscritura.has(code))) return course
    return { ...course, prereq: remap(course.prereq), coreq: remap(course.coreq) }
  })
}

/**
 * Con Pensar, Comunicar y Colaborar, a lo mucho una Escritura aprobada (la que se vio antes de la
 * transicion). Devuelve true si marcar `code` romperia esa regla: la segunda Escritura con Pensar,
 * Comunicar y Colaborar aprobado, o Pensar, Comunicar y Colaborar con las dos Escrituras aprobadas.
 * Desmarcar nunca se bloquea.
 */
export function isCommunicationToggleBlocked(code: string, completedCodes: Set<string>): boolean {
  if (completedCodes.has(code)) return false
  const escrituras = [...ESCRITURA_I_CODES, ...ESCRITURA_II_CODES]
  const approvedEscrituras = escrituras.filter(other => completedCodes.has(other)).length
  if (code === PCC_CODE) return approvedEscrituras >= 2
  if (!escrituras.includes(code)) return false
  return completedCodes.has(PCC_CODE) && approvedEscrituras >= 1
}

/** Etiqueta corta de la transicion para la tarjeta de un curso (o null si no aplica). */
export function transitionBadgeLabel(course: Course): string | null {
  switch (course.transitionStatus) {
    case 'not-needed': return 'No necesario'
    case 'planned-new': return 'Nuevo'
    case 'approved-new': return 'Nuevo'
    case 'added': return 'Transición'
    default: return null
  }
}
