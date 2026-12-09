import type { Course } from '@/lib/types'

/**
 * Reglas de transicion del DISC para estudiantes del pensum antiguo (ingreso antes de 2025-20).
 * Fuente: "Reglas de transicion nuevo plan de estudios DISC - estudiantes antiguos".
 *
 * Infraestructura: segun lo que ya vio el estudiante, los cupos de ISIS-1304, ISIS-2203 e
 * ISIS-3204 del pensum antiguo se cumplen con cursos nuevos:
 *   Escenario 1 (no vio ninguno):        ISIS-1311, ISIS-2311, ISIS-3311
 *   Escenario 2 (solo vio ISIS-1304):    ISIS-1304, ISIS-1311, ISIS-2311
 *   Escenario 3 (vio ISIS-1304 y 2203):  ISIS-1304, ISIS-2203, ISIS-2311
 *
 * Caja de ISIS-3302: si no ha visto ISIS-1404, ISIS-1304 ni ISIS-3302, la caja tambien se cumple
 * con ISIS-3425, ISIS-3211, ISIS-3710, ISIS-2214 o un curso ISIS-4XXX de MISIS. El curso elegido
 * ocupa la casilla de ISIS-3302: un curso solo cumple una casilla. Si es ISIS-3425 o ISIS-3710
 * (que en el pensum antiguo son "una de las dos"), la otra queda obligatoria.
 */

export type InfraScenario = 1 | 2 | 3

const TRANSITION_TITLE = 'Transición DISC (nuevo plan de estudios)'

export const ISIS_OLD_RULESET = 'isis-old'

const OLD_1304 = 'ISIS-1304'
const OLD_2203 = 'ISIS-2203'
const OLD_3204 = 'ISIS-3204'
const BOX_3302 = 'ISIS-3302'
const BOX_3302_SEEN_CODES = ['ISIS-1404', BOX_3302]

// Prerrequisitos de los cursos nuevos traducidos al pensum antiguo con las homologaciones
// (2213 -> 3510, 2212 -> 2503, RLEC -> LENG-2999). ISIS-2214 oficial: (ISIS-2212 O ISIS-2503) Y
// (ESCR-1102 O CCOM-1100) Y ingles. ISIS-3425 e ISIS-3710 ya estan en el pensum antiguo y conservan
// sus datos.
export const BOX_3302_ALTERNATIVES = [
  { code: 'ISIS-3425', name: 'Sistemas Empresariales', prereq: [] as string[] },
  { code: 'ISIS-3211', name: 'Fábricas de Software Globales', prereq: ['ISIS-3510', 'ISIS-3311', 'ESCR-1102', 'LENG-2999'] },
  { code: 'ISIS-3710', name: 'Programación con Tecnologías Web', prereq: [] as string[] },
  { code: 'ISIS-2214', name: 'Tecnologías Emergentes para Ingeniería de Software', prereq: ['ISIS-2503', 'ESCR-1102', 'LENG-2999'] },
  { code: 'ISIS-4XXX', name: 'Curso de la Maestría MISIS', prereq: ['ISIS-1105', 'IIND-2106', 'LENG-2999'] },
]

export const BOX_3302_CODE = BOX_3302
export const BOX_3302_NAME = 'Modelado, Simulación y Optimización'

type NewCourse = { code: string; name: string; prereq: string[] }

// Prerrequisitos traducidos al pensum antiguo con las homologaciones (1511 -> 2304,
// 2212 -> 2503, RLEC -> LENG-2999). ISIS-2311 pide (ISIS-1304 O ISIS-1311) segun la regla oficial:
// con ISIS-1304 ya vista (escenarios 2 y 3) no espera a ISIS-1311.
const NEW_1311: NewCourse = { code: 'ISIS-1311', name: 'Tecnologías e Infraestructura de Cómputo', prereq: ['ISIS-1226'] }
const NEW_2311_AFTER_1311: NewCourse = { code: 'ISIS-2311', name: 'Redes y Servicios de Comunicaciones', prereq: ['ISIS-1311'] }
const NEW_2311_AFTER_1304: NewCourse = { ...NEW_2311_AFTER_1311, prereq: ['ISIS-1304'] }
const NEW_3311: NewCourse = { code: 'ISIS-3311', name: 'Ciberseguridad', prereq: ['ISIS-2311', 'ISIS-2304', 'ISIS-2503', 'ESCR-1102', 'LENG-2999'] }

// Cupo del pensum antiguo -> curso nuevo que lo ocupa en cada escenario.
const SCENARIO_SLOTS: Record<InfraScenario, Record<string, NewCourse>> = {
  1: { [OLD_1304]: NEW_1311, [OLD_2203]: NEW_2311_AFTER_1311, [OLD_3204]: NEW_3311 },
  2: { [OLD_2203]: NEW_1311, [OLD_3204]: NEW_2311_AFTER_1304 },
  3: { [OLD_3204]: NEW_2311_AFTER_1304 },
}

export const SCENARIO_ROUTES: Record<InfraScenario, string[]> = {
  1: ['ISIS-1311', 'ISIS-2311', 'ISIS-3311'],
  2: ['ISIS-1304', 'ISIS-1311', 'ISIS-2311'],
  3: ['ISIS-1304', 'ISIS-2203', 'ISIS-2311'],
}

export const SCENARIO_SUMMARIES: Record<InfraScenario, string> = {
  1: 'No has visto ningún curso de infraestructura del pensum antiguo.',
  2: 'Solo viste ISIS-1304 Fundamentos de Infraestructura Tecnológica.',
  3: 'Viste ISIS-1304 e ISIS-2203 Infraestructura Computacional.',
}

export const INFRA_COURSE_NAMES: Record<string, string> = {
  'ISIS-1304': 'Fundamentos de Infraestructura Tecnológica',
  'ISIS-2203': 'Infraestructura Computacional',
  'ISIS-1311': NEW_1311.name,
  'ISIS-2311': NEW_2311_AFTER_1311.name,
  'ISIS-3311': NEW_3311.name,
}

export function isIsisInfraTransitionApplicable(ruleset?: string | null): boolean {
  return ruleset === ISIS_OLD_RULESET
}

/** Cursos del pensum antiguo que el escenario da por vistos: quedan aprobados y bloqueados. */
export function scenarioApprovedCodes(scenario: InfraScenario): string[] {
  if (scenario === 3) return [OLD_1304, OLD_2203]
  if (scenario === 2) return [OLD_1304]
  return []
}

export const SCENARIO_TRACKED_CODES = [OLD_1304, OLD_2203]

/** Escenario inicial (antes de que el estudiante lo elija): segun lo que tenga marcado. */
export function detectInfraScenario(completedCodes: Set<string>): InfraScenario {
  if (completedCodes.has(OLD_1304) && completedCodes.has(OLD_2203)) return 3
  if (completedCodes.has(OLD_1304)) return 2
  return 1
}

/**
 * La caja de ISIS-3302 se amplia solo si, al llegar la transicion, no habia visto ISIS-1404,
 * ISIS-1304 ni ISIS-3302: escenario 1 y la respuesta del cuestionario. No depende de lo que
 * apruebe despues (si no, al aprobar ISIS-1404 mas adelante la caja se cerraria).
 */
export function isBox3302OpenFor(scenario: InfraScenario, seen1404or3302: boolean): boolean {
  return scenario === 1 && !seen1404or3302
}

/** Respuesta inicial a "ya habia visto ISIS-1404 o ISIS-3302" (antes del cuestionario): segun lo marcado. */
export function guessSeen1404or3302(completedCodes: Set<string>): boolean {
  return BOX_3302_SEEN_CODES.some(code => completedCodes.has(code))
}

export type InfraTransitionChoices = {
  // Respondio (o cerro) el cuestionario de entrada.
  answered: boolean
  // Escenario elegido en el cuestionario o en el panel. Manda sobre lo que este marcado en el mapa.
  scenario?: InfraScenario
  // Respuesta del cuestionario: ya vio ISIS-1404 o ISIS-3302 (cierra la caja de ISIS-3302).
  seen1404or3302?: boolean
  // Curso con el que cumple la caja de ISIS-3302 si esta abierta (por defecto, ISIS-3302).
  box3302Course?: string
}

const choicesKey = (storageKey: string) => `${storageKey}-isis-infra-transition`

/**
 * Limpia elecciones que vienen de localStorage o de un enlace compartido (no confiables): solo
 * pasan valores conocidos. Devuelve null si no es un objeto.
 */
export function sanitizeInfraTransitionChoices(value: unknown): InfraTransitionChoices | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const parsed = value as Record<string, unknown>
  const scenario = parsed.scenario === 1 || parsed.scenario === 2 || parsed.scenario === 3 ? parsed.scenario : undefined
  const box3302Course = BOX_3302_ALTERNATIVES.some(alt => alt.code === parsed.box3302Course) ? parsed.box3302Course as string : undefined
  return { answered: parsed.answered === true, scenario, seen1404or3302: parsed.seen1404or3302 === true, box3302Course }
}

/** Elecciones guardadas para este storageKey, o null si el estudiante nunca respondio ni eligio nada. */
export function readStoredInfraTransitionChoices(storageKey: string): InfraTransitionChoices | null {
  try {
    const raw = window.localStorage.getItem(choicesKey(storageKey))
    return raw ? sanitizeInfraTransitionChoices(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function getInfraTransitionChoices(storageKey: string): InfraTransitionChoices {
  return readStoredInfraTransitionChoices(storageKey) ?? { answered: false }
}

export function saveInfraTransitionChoices(choices: InfraTransitionChoices, storageKey: string) {
  try {
    window.localStorage.setItem(choicesKey(storageKey), JSON.stringify(choices))
  } catch {
    // Sin almacenamiento: la eleccion dura mientras la pagina este abierta.
  }
}

/** Borra las elecciones guardadas: al abrir de nuevo el pensum vuelve a salir el cuestionario. */
export function clearInfraTransitionChoices(storageKey: string) {
  try {
    window.localStorage.removeItem(choicesKey(storageKey))
  } catch {
    // Sin almacenamiento: no hay nada guardado que borrar.
  }
}

/** Ajusta el pensum antiguo al escenario de infraestructura y a la caja de ISIS-3302. */
export function applyIsisInfraTransition(courses: Course[], scenario: InfraScenario, box3302Open: boolean, box3302Course: string = BOX_3302): Course[] {
  const slots = SCENARIO_SLOTS[scenario]
  const replacedBy = new Map(Object.entries(slots).map(([oldCode, next]) => [oldCode, next.code]))
  const approvedByScenario = new Set(scenarioApprovedCodes(scenario))

  // Curso elegido para la caja de ISIS-3302: ocupa esa casilla y deja la suya (si la tenia).
  const boxChoice = box3302Open ? BOX_3302_ALTERNATIVES.find(alt => alt.code === box3302Course) : undefined
  const boxOriginal = boxChoice ? courses.find(course => course.code === boxChoice.code) : undefined
  const boxPeers = new Set(boxOriginal?.optionalGroup
    ? courses.filter(course => course.optionalGroup === boxOriginal.optionalGroup && course.code !== boxOriginal.code).map(course => course.code)
    : [])
  if (boxChoice) replacedBy.set(BOX_3302, boxChoice.code)
  const renameRef = (code: string) => replacedBy.get(code) ?? code

  return courses.flatMap((course): Course[] => {
    if (boxChoice && course.code === boxChoice.code) return []

    if (boxChoice && course.code === BOX_3302) {
      return [{
        ...course,
        code: boxChoice.code,
        name: boxOriginal?.name ?? boxChoice.name,
        credits: boxOriginal?.credits ?? course.credits,
        prereq: (boxOriginal?.prereq ?? boxChoice.prereq).map(renameRef),
        coreq: [],
        category: boxOriginal?.category ?? course.category,
        description: boxOriginal?.description,
        isHomologable: undefined,
        optionalGroup: undefined,
        isOptional: undefined,
        transitionStatus: 'added',
        transitionTitle: TRANSITION_TITLE,
        transitionNote: `Cumple la casilla de ISIS-3302 ${BOX_3302_NAME}. Puedes cambiarlo en el panel "Transición DISC".`,
      }]
    }

    const next = slots[course.code]
    if (next) {
      return [{
        ...course,
        code: next.code,
        name: next.name,
        prereq: next.prereq,
        coreq: [],
        transitionStatus: 'added' as const,
        transitionTitle: TRANSITION_TITLE,
        transitionNote: `Escenario ${scenario} de infraestructura: este cupo de ${course.code} ${course.name} se cumple con ${next.code}.`,
      }]
    }

    const updated: Course = {
      ...course,
      prereq: course.prereq.map(renameRef),
      coreq: course.coreq.map(renameRef),
    }

    if (boxPeers.has(course.code)) {
      updated.optionalGroup = undefined
      updated.isOptional = undefined
      updated.transitionStatus = 'added'
      updated.transitionTitle = TRANSITION_TITLE
      updated.transitionNote = `Como ${boxChoice?.code} cumple la casilla de ISIS-3302, ${course.code} queda obligatoria: un curso solo cumple una casilla.`
    }

    if (approvedByScenario.has(course.code)) {
      updated.transitionStatus = 'added'
      updated.transitionTitle = TRANSITION_TITLE
      updated.transitionNote = `Aprobado según tu escenario ${scenario} de infraestructura. Para cambiarlo, elige otro escenario en el panel "Transición DISC".`
    }

    if (course.code === BOX_3302 && box3302Open) {
      updated.transitionStatus = 'added'
      updated.transitionTitle = TRANSITION_TITLE
      updated.transitionNote = `Como no habías visto ISIS-1404, ISIS-1304 ni ISIS-3302, esta casilla también se cumple con: ${BOX_3302_ALTERNATIVES.map(alt => `${alt.code} ${alt.name}`).join(', ')}. Elige el curso en el panel "Transición DISC".`
    }
    return [updated]
  })
}
