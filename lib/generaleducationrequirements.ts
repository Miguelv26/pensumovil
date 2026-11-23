/**
 * Fuente unica de verdad de los requisitos de grado transversales de Uniandes que se pueden
 * verificar automaticamente contra los datos de un pensum (courses[]):
 *
 *   1. CBU (Ciclo Basico Uniandino)
 *   2. Curso de comunicacion (Escritura I/II o Pensar-Comunicar-Colaborar, etiqueta
 *      'espanol-escritura'). OJO: estos cursos NO cumplen el requisito de Español, que se cumple
 *      con la Prueba de Logro de Español (ver abajo); la auditoria solo valida que el pensum los
 *      traiga, y el avance del estudiante (computeGeneralEducationProgress) no los muestra.
 *   3. Constitucion y Democracia (exento solo para Derecho)
 *   4. Idioma extranjero: Lectura en Ingles (antes de 80 creditos)
 *   5. Idioma extranjero: Dominio de una lengua extranjera
 *   6. CLE (Cursos de Libre Eleccion), minimo 6 creditos
 *
 * Formacion Etica (tipo Epsilon), Tipo E, y Prueba de Logro de Español NO estan aqui: no son
 * cursos de malla, se cumplen con cualquier curso de la oferta semestral marcado como tal (o
 * son un tramite), y por lo tanto no son verificables contra el pensum estatico. El estudiante
 * los marca a mano (lib/manualRequirements.ts) y su contenido informativo vive en
 * lib/electivesInfoRegistry.ts (ver tipoEpsilon / pruebaLogroEspanol).
 *
 * Los de idioma (4 y 5) se auditan en el pensum, pero no salen en el avance del estudiante: sus
 * marcadores (RLEC/LENG-) ya se ven y se marcan como cursos en el mapa.
 *
 * Fuente: https://registroapps.uniandes.edu.co/RequisitosPregrado/Inicio.php
 * (consultar tambien https://educaciongeneral.uniandes.edu.co para el detalle del CBU).
 *
 * IMPORTANTE: este modulo es la referencia que usa el test de auditoria
 * (lib/__tests__/generaleducationcompliance.test.ts). Cualquier carrera nueva que se
 * agregue al catalogo (data/faculties/index.json) DEBE quedar registrada en
 * CAREER_GENERAL_EDUCATION_COMPLIANCE de este archivo o el test fallara.
 * Ver AGREGAR_CARRERA.md, seccion "Requisitos de Educacion General obligatorios".
 */

import type { Course, GeneralEducationTag } from '@/lib/types'

// El CBU cambio de estructura el 2026-20. Antes de eso: 7 cursos de 2 creditos (14 creditos).
// Desde 2026-20: 5 cursos de 3 creditos (15 creditos).
export type CbuModel = 'legacy-pre-2026-2' | 'new-2026-2'

export type GeneralEducationComplianceOptions = {
  cbuModel: CbuModel
  // Derecho es la unica carrera exenta del curso de Constitucion y Democracia.
  constitucionExempt?: boolean
}

export type GeneralEducationIssueSeverity = 'error' | 'warning'

export type GeneralEducationRequirement =
  | 'cbu'
  | 'espanol'
  | 'constitucion'
  | 'idioma-lectura'
  | 'idioma-dominio'
  | 'cle'

export type GeneralEducationIssue = {
  requirement: GeneralEducationRequirement
  severity: GeneralEducationIssueSeverity
  message: string
}

// Requisitos que muestra el avance del estudiante. Sin 'espanol': Escritura y CCOM-1100 no cumplen
// el requisito de Español (es la Prueba de Logro, que el estudiante marca a mano: ver
// lib/manualRequirements.ts). Sin los de idioma: sus marcadores ya se ven como cursos en el mapa.
export type GeneralEducationProgressRequirement = Exclude<GeneralEducationRequirement, 'espanol' | 'idioma-lectura' | 'idioma-dominio'>

export const GENERAL_EDUCATION_REQUIREMENT_LABELS: Record<GeneralEducationProgressRequirement, string> = {
  cbu: 'CBU',
  constitucion: 'Constitución y Democracia',
  cle: 'CLE',
}

// Requisitos que se cumplen con un curso (o marcador administrativo) etiquetado, sin contar creditos.
type CourseRequirement = Exclude<GeneralEducationRequirement, 'cbu' | 'cle'>

const REQUIREMENT_TAG: Record<CourseRequirement, GeneralEducationTag> = {
  espanol: 'espanol-escritura',
  constitucion: 'constitucion-democracia',
  'idioma-lectura': 'idioma-lectura-ingles',
  'idioma-dominio': 'idioma-dominio',
}

const CBU_AREA_LABELS: Partial<Record<GeneralEducationTag, string>> = {
  'cbu-colombia': 'Colombia',
  'cbu-cultura-artes-humanidades': 'Cultura, Artes y Humanidades',
  'cbu-ciencia-tecnologia-sociedad': 'Ciencia, Tecnología y Sociedad',
  'cbu-pensamiento-cientifico': 'Pensamiento Científico',
}

const CBU_RULES: Record<CbuModel, { totalCredits: number; requiredTags: GeneralEducationTag[]; areaTags: GeneralEducationTag[] }> = {
  'legacy-pre-2026-2': {
    totalCredits: 14,
    requiredTags: ['cbu-colombia', 'cbu-cultura-artes-humanidades', 'cbu-pensamiento-cientifico'],
    areaTags: ['cbu-colombia', 'cbu-cultura-artes-humanidades', 'cbu-pensamiento-cientifico', 'cbu-libre'],
  },
  'new-2026-2': {
    totalCredits: 15,
    requiredTags: ['cbu-colombia', 'cbu-cultura-artes-humanidades', 'cbu-ciencia-tecnologia-sociedad'],
    areaTags: ['cbu-colombia', 'cbu-cultura-artes-humanidades', 'cbu-ciencia-tecnologia-sociedad', 'cbu-libre'],
  },
}

const CLE_MIN_CREDITS = 6

function creditsByTag(courses: Course[], tag: GeneralEducationTag): number {
  return courses.filter(c => c.generalEducationTag === tag).reduce((sum, c) => sum + (c.credits || 0), 0)
}

function hasTag(courses: Course[], tag: GeneralEducationTag): boolean {
  return courses.some(c => c.generalEducationTag === tag)
}

function countByTag(courses: Course[], tag: GeneralEducationTag): number {
  return courses.filter(c => c.generalEducationTag === tag).length
}

function cbuCredits(courses: Course[], cbuModel: CbuModel): number {
  return CBU_RULES[cbuModel].areaTags.reduce((sum, tag) => sum + creditsByTag(courses, tag), 0)
}

function missingCbuAreaTags(courses: Course[], cbuModel: CbuModel): GeneralEducationTag[] {
  return CBU_RULES[cbuModel].requiredTags.filter(tag => !hasTag(courses, tag))
}

/**
 * Audita un dataset de cursos contra los 7 requisitos de grado transversales.
 * No lanza excepciones: devuelve la lista de incumplimientos encontrados para que el
 * caller (test, script de validacion) decida que hacer con ellos. El avance de un estudiante
 * (lo que muestra el mapa de cursos) lo calcula computeGeneralEducationProgress.
 */
export function auditGeneralEducationRequirements(
  courses: Course[],
  options: GeneralEducationComplianceOptions
): GeneralEducationIssue[] {
  const issues: GeneralEducationIssue[] = []
  const cbuRule = CBU_RULES[options.cbuModel]

  // 1. CBU: credito total esperado + al menos un curso por cada area obligatoria
  //    (Colombia, Cultura-Artes-Humanidades, y el area cientifica con el nombre que
  //    corresponda segun el modelo: "Pensamiento Cientifico" antes de 2026-20, o
  //    "Ciencia, Tecnologia y Sociedad" desde 2026-20 en adelante).
  const cbuTotalCredits = cbuCredits(courses, options.cbuModel)
  if (cbuTotalCredits !== cbuRule.totalCredits) {
    issues.push({
      requirement: 'cbu',
      severity: 'error',
      message: `CBU: se esperaban ${cbuRule.totalCredits} créditos (modelo ${options.cbuModel}), se encontraron ${cbuTotalCredits}.`,
    })
  }
  for (const requiredTag of missingCbuAreaTags(courses, options.cbuModel)) {
    issues.push({
      requirement: 'cbu',
      severity: 'error',
      message: `CBU: falta un curso etiquetado '${requiredTag}'.`,
    })
  }

  // 2. Español: Escritura I/II o Pensar-Comunicar-Colaborar.
  if (!hasTag(courses, REQUIREMENT_TAG.espanol)) {
    issues.push({
      requirement: 'espanol',
      severity: 'error',
      message: "Español: falta un curso etiquetado 'espanol-escritura' (Escritura I/II o Pensar, Comunicar y Colaborar).",
    })
  }

  // 3. Constitucion y Democracia (exento solo Derecho).
  if (!options.constitucionExempt && !hasTag(courses, REQUIREMENT_TAG.constitucion)) {
    issues.push({
      requirement: 'constitucion',
      severity: 'error',
      message: "Constitución y Democracia: falta un curso etiquetado 'constitucion-democracia' (o marcar constitucionExempt para Derecho).",
    })
  }

  // 4. Idioma: lectura en ingles.
  if (!hasTag(courses, REQUIREMENT_TAG['idioma-lectura'])) {
    issues.push({
      requirement: 'idioma-lectura',
      severity: 'error',
      message: "Idioma: falta un marcador etiquetado 'idioma-lectura-ingles'.",
    })
  }

  // 5. Idioma: dominio de lengua extranjera.
  if (!hasTag(courses, REQUIREMENT_TAG['idioma-dominio'])) {
    issues.push({
      requirement: 'idioma-dominio',
      severity: 'error',
      message: "Idioma: falta un marcador etiquetado 'idioma-dominio'.",
    })
  }

  // 6. CLE: minimo 6 creditos.
  const cleCredits = creditsByTag(courses, 'cle')
  if (cleCredits < CLE_MIN_CREDITS) {
    issues.push({
      requirement: 'cle',
      severity: 'error',
      message: `CLE: se esperaban mínimo ${CLE_MIN_CREDITS} créditos etiquetados 'cle', se encontraron ${cleCredits}.`,
    })
  }

  return issues
}

export type GeneralEducationProgressStatus = 'met' | 'pending' | 'exempt'

export type GeneralEducationProgress = {
  requirement: GeneralEducationProgressRequirement
  label: string
  status: GeneralEducationProgressStatus
  // Creditos para CBU y CLE; cursos (o marcadores) para el resto.
  unit: 'credits' | 'courses'
  completed: number
  required: number
  // Solo CBU: nombres de las areas obligatorias que aun no tienen un curso aprobado.
  missingAreas?: string[]
}

/**
 * Avance de un estudiante en los requisitos verificables, a partir de los cursos que ya aprobo.
 * A diferencia de la auditoria (que valida que el pensum ofrezca cada requisito), aqui se cuenta
 * lo aprobado: CBU y CLE por creditos minimos, y Constitucion exige aprobar todos los cursos del
 * pensum con esa etiqueta. Español e idiomas no estan: ver GeneralEducationProgressRequirement.
 *
 * `completedCourses` debe traer los creditos y etiquetas con los que ya cuenta cada curso
 * (homologaciones y elecciones de cursos optativos resueltas): ver resolveCountedCompletedCourses
 * en lib/services/optionalCoursesService.ts.
 */
export function computeGeneralEducationProgress(
  pensumCourses: Course[],
  completedCourses: Course[],
  options: GeneralEducationComplianceOptions
): GeneralEducationProgress[] {
  const cbuRule = CBU_RULES[options.cbuModel]
  const cbuCompleted = cbuCredits(completedCourses, options.cbuModel)
  const missingAreas = missingCbuAreaTags(completedCourses, options.cbuModel).map(tag => CBU_AREA_LABELS[tag] ?? tag)
  const cleCompleted = creditsByTag(completedCourses, 'cle')

  const byCourses = (requirement: Extract<CourseRequirement, GeneralEducationProgressRequirement>): GeneralEducationProgress => {
    const tag = REQUIREMENT_TAG[requirement]
    // Si el pensum no trae el curso, igual se exige uno: queda pendiente.
    const required = Math.max(1, countByTag(pensumCourses, tag))
    const completed = Math.min(required, countByTag(completedCourses, tag))
    return {
      requirement,
      label: GENERAL_EDUCATION_REQUIREMENT_LABELS[requirement],
      status: completed >= required ? 'met' : 'pending',
      unit: 'courses',
      completed,
      required,
    }
  }

  const constitucion: GeneralEducationProgress = options.constitucionExempt
    ? {
        requirement: 'constitucion',
        label: GENERAL_EDUCATION_REQUIREMENT_LABELS.constitucion,
        status: 'exempt',
        unit: 'courses',
        completed: 0,
        required: 0,
      }
    : byCourses('constitucion')

  return [
    {
      requirement: 'cbu',
      label: GENERAL_EDUCATION_REQUIREMENT_LABELS.cbu,
      status: cbuCompleted >= cbuRule.totalCredits && missingAreas.length === 0 ? 'met' : 'pending',
      unit: 'credits',
      completed: cbuCompleted,
      required: cbuRule.totalCredits,
      missingAreas,
    },
    constitucion,
    {
      requirement: 'cle',
      label: GENERAL_EDUCATION_REQUIREMENT_LABELS.cle,
      status: cleCompleted >= CLE_MIN_CREDITS ? 'met' : 'pending',
      unit: 'credits',
      completed: cleCompleted,
      required: CLE_MIN_CREDITS,
    },
  ]
}

/**
 * Registro declarativo: que modelo de CBU y que excepciones aplican a cada ruleset de
 * carrera registrado en careerRulesetConfigRegistry.ts / data/faculties/index.json.
 * Toda carrera/ruleset ACTIVO debe tener una entrada aqui (el test de auditoria lo exige).
 */
export const CAREER_GENERAL_EDUCATION_COMPLIANCE: Record<string, GeneralEducationComplianceOptions> = {
  'isis-old': { cbuModel: 'legacy-pre-2026-2' },
  'isis-2025': { cbuModel: 'legacy-pre-2026-2' },
  'isis-2026-2': { cbuModel: 'new-2026-2' },
  'iqui-2021': { cbuModel: 'legacy-pre-2026-2' },
  'iqui-2025-diferencial': { cbuModel: 'legacy-pre-2026-2' },
  'iqui-2025-precalculo': { cbuModel: 'legacy-pre-2026-2' },
  'iqui-2026-diferencial': { cbuModel: 'new-2026-2' },
  'iqui-2026-precalculo': { cbuModel: 'new-2026-2' },
  'civil-2026': { cbuModel: 'new-2026-2' },
  'ambiental-2026': { cbuModel: 'new-2026-2' },
  'iind-2026': { cbuModel: 'new-2026-2' },
  'ibio-2026': { cbuModel: 'new-2026-2' },
  'ielc-2026': { cbuModel: 'new-2026-2' },
  'iele-2026': { cbuModel: 'new-2026-2' },
  'imec-2026': { cbuModel: 'new-2026-2' },
  'imec-2026-precalculo': { cbuModel: 'new-2026-2' },
  'iele-ielc-doble-2026': { cbuModel: 'new-2026-2' },
  // Carreras 2026-20 fuera de Ingenieria
  'administracion-2026': { cbuModel: 'new-2026-2' },
  'economia-2026-alt1': { cbuModel: 'new-2026-2' },
  'economia-2026-alt2': { cbuModel: 'new-2026-2' },
  'biologia-2026': { cbuModel: 'new-2026-2' },
  'fisica-2026': { cbuModel: 'new-2026-2' },
  'geociencias-2026': { cbuModel: 'new-2026-2' },
  'matematicas-2026': { cbuModel: 'new-2026-2' },
  'microbiologia-2026': { cbuModel: 'new-2026-2' },
  'quimica-2026': { cbuModel: 'new-2026-2' },
  'medicina-2026': { cbuModel: 'new-2026-2' },
  'arquitectura-2026': { cbuModel: 'new-2026-2' },
  'diseno-2026': { cbuModel: 'new-2026-2' },
  'arte-2026': { cbuModel: 'new-2026-2' },
  'historia-del-arte-2026': { cbuModel: 'new-2026-2' },
  'literatura-2026': { cbuModel: 'new-2026-2' },
  'musica-general': { cbuModel: 'new-2026-2' },
  'musica-canto': { cbuModel: 'new-2026-2' },
  'musica-canto-secundario': { cbuModel: 'new-2026-2' },
  'musica-composicion': { cbuModel: 'new-2026-2' },
  'musica-composicion-secundaria': { cbuModel: 'new-2026-2' },
  'musica-composicion-cine-y-medios': { cbuModel: 'new-2026-2' },
  'musica-composicion-medios-electronicos': { cbuModel: 'new-2026-2' },
  'musica-composicion-popular': { cbuModel: 'new-2026-2' },
  'musica-instrumento-clasico': { cbuModel: 'new-2026-2' },
  'musica-instrumento-clasico-secundaria': { cbuModel: 'new-2026-2' },
  'musica-instrumento-popular': { cbuModel: 'new-2026-2' },
  'musica-instrumento-popular-secundaria': { cbuModel: 'new-2026-2' },
  'musica-piano-solista': { cbuModel: 'new-2026-2' },
  'musica-piano-colaborativo': { cbuModel: 'new-2026-2' },
  'musica-produccion-audio': { cbuModel: 'new-2026-2' },
  'musica-produccion-audio-secundaria': { cbuModel: 'new-2026-2' },
  'musica-produccion-musical': { cbuModel: 'new-2026-2' },
  'musica-produccion-musical-secundaria': { cbuModel: 'new-2026-2' },
  'narrativas-digitales-2026': { cbuModel: 'new-2026-2' },
  'data-2026': { cbuModel: 'new-2026-2' },
  'derecho-2026': { cbuModel: 'new-2026-2', constitucionExempt: true },
  'antropologia-2026': { cbuModel: 'new-2026-2' },
  'ciencia-politica-2026': { cbuModel: 'new-2026-2' },
  'estudios-globales-2026': { cbuModel: 'new-2026-2' },
  'filosofia-2026': { cbuModel: 'new-2026-2' },
  'historia-2026': { cbuModel: 'new-2026-2' },
  'lenguas-y-cultura-frances-estudios-culturales': { cbuModel: 'new-2026-2' },
  'lenguas-y-cultura-frances-pedagogia': { cbuModel: 'new-2026-2' },
  'lenguas-y-cultura-aleman-estudios-culturales': { cbuModel: 'new-2026-2' },
  'lenguas-y-cultura-aleman-pedagogia': { cbuModel: 'new-2026-2' },
  'lenguas-y-cultura-ingles-estudios-culturales': { cbuModel: 'new-2026-2' },
  'lenguas-y-cultura-ingles-pedagogia': { cbuModel: 'new-2026-2' },
  'psicologia-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-artes-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-biologia-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-educacion-infantil-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-espanol-filologia-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-filosofia-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-fisica-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-historia-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-matematicas-2026': { cbuModel: 'new-2026-2' },
  'licenciatura-quimica-2026': { cbuModel: 'new-2026-2' },
}

export function getGeneralEducationComplianceOptions(ruleset: string | undefined): GeneralEducationComplianceOptions | null {
  if (!ruleset) return null
  return CAREER_GENERAL_EDUCATION_COMPLIANCE[ruleset] ?? null
}

/**
 * Plantilla lista para copiar/pegar al agregar una carrera nueva. Incluye los 6 elementos
 * verificables contra el pensum (CBU x5, Español, Constitución, Idioma x2) con la etiqueta
 * generalEducationTag correcta. Los codigos de curso (CBUC-1101, DERE-1300, etc.) son los
 * oficiales de Uniandes y NO deberian cambiarse; los codigos "-XXXX" son electivas de oferta
 * variable y si pueden ajustarse si la carrera reusa un codigo propio.
 *
 * Formacion Etica y Prueba de Logro de Español NO van aqui (no son cursos de malla, ver nota
 * en GeneralEducationTag). Si la carrera nueva necesita texto informativo para esos dos temas
 * o para Tipo E, agregalo/confirmalo en lib/electivesInfoRegistry.ts (tipoEpsilon /
 * pruebaLogroEspanol), que es lo que renderiza el modal de ayuda de la UI.
 *
 * IMPORTANTE: copiar solo el bloque que corresponda (nuevo 2026-2 o legacy pre-2026-2), no
 * ambos, y ajustar 'semester' a donde tenga sentido en el pensum de la carrera. El CLE
 * (minimo 6 creditos) NO va en esta plantilla porque cada carrera ya suele traer sus propios
 * cursos CLE-N; solo asegurate de ponerles generalEducationTag: 'cle' y de que sumen >= 6.
 */
export const NEW_CAREER_GENERAL_EDUCATION_TEMPLATE: Record<CbuModel, Course[]> = {
  'new-2026-2': [
    {
      code: 'CBUC-1101',
      name: 'Colombia: Espacio, Tiempo, Diferencia',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-colombia',
      category: ['Educación General'],
      description: 'Curso común obligatorio del área Colombia (CBUC).',
    },
    {
      code: 'CBUH-XXXX',
      name: 'CBU - Cultura, Artes y Humanidades',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-cultura-artes-humanidades',
      category: ['Educación General'],
      description: 'Curso del área Cultura, Artes y Humanidades (CBUH), de oferta semestral variable.',
    },
    {
      code: 'CBUT-XXXX',
      name: 'CBU - Ciencia, Tecnología y Sociedad',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-ciencia-tecnologia-sociedad',
      category: ['Educación General'],
      description: 'Curso del área Ciencia, Tecnología y Sociedad (CBUT), de oferta semestral variable.',
    },
    {
      code: 'CBU1-XXXX',
      name: 'CBU (libre elección)',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-libre',
      category: ['Educación General'],
      description: 'Primero de los dos cursos CBU de libre elección (cualquier área).',
    },
    {
      code: 'CBU2-XXXX',
      name: 'CBU (libre elección)',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-libre',
      category: ['Educación General'],
      description: 'Segundo de los dos cursos CBU de libre elección (cualquier área).',
    },
    {
      code: 'CCOM-1100',
      name: 'Pensar, Comunicar y Colaborar',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'espanol-escritura',
      category: ['Educación General'],
      description: 'Requisito de Español/Comunicación desde 2026-20 (reemplaza a Escritura Universitaria I y II).',
    },
    {
      code: 'DERE-1300',
      name: 'Constitución y Democracia',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'constitucion-democracia',
      category: ['Educación General'],
      description: 'Requisito de grado obligatorio para todo estudiante de pregrado, excepto Derecho.',
    },
    {
      code: 'RLEC',
      name: 'Requisito Lectura Inglés',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'idioma-lectura-ingles',
      category: ['Educación General'],
      description: 'Marcador administrativo: debe cumplirse antes de completar 80 créditos aprobados.',
    },
    {
      code: 'LENG-3999',
      name: 'Requisito de Idiomas',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'idioma-dominio',
      category: ['Educación General'],
      description: 'Marcador administrativo del requisito de dominio de una lengua extranjera.',
    },
  ],
  'legacy-pre-2026-2': [
    {
      code: 'CBCC-1177',
      name: 'COL: Espacio, Tiempo, Diferencia',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-colombia',
      category: ['Educación General'],
      description: 'Curso común obligatorio del área Colombia.',
    },
    {
      code: 'CBCO-XXXX',
      name: 'ELECTIVA CBU - Colombia',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-colombia',
      category: ['Educación General'],
      description: 'Curso adicional del área Colombia, de oferta semestral variable.',
    },
    {
      code: 'CBCA-XXXX',
      name: 'ELECTIVA CBU - Cultura, Artes y Humanidades',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-cultura-artes-humanidades',
      category: ['Educación General'],
      description: 'Curso del área Cultura, Artes y Humanidades, de oferta semestral variable.',
    },
    {
      code: 'CBPC-XXXX',
      name: 'ELECTIVA CBU - Pensamiento Científico',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-pensamiento-cientifico',
      category: ['Educación General'],
      description: 'Curso del área Pensamiento Científico, de oferta semestral variable.',
    },
    {
      code: 'CBU1-XXXX',
      name: 'ELECTIVA CBU (libre elección)',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-libre',
      category: ['Educación General'],
      description: 'Curso CBU de libre elección (cualquier área).',
    },
    {
      code: 'CBU2-XXXX',
      name: 'ELECTIVA CBU (libre elección)',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-libre',
      category: ['Educación General'],
      description: 'Curso CBU de libre elección (cualquier área).',
    },
    {
      code: 'CBU3-XXXX',
      name: 'ELECTIVA CBU (libre elección)',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'cbu-libre',
      category: ['Educación General'],
      description: 'Curso CBU de libre elección (cualquier área).',
    },
    {
      code: 'ESCR-1101',
      name: 'Escritura Universitaria I',
      credits: 2,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'espanol-escritura',
      category: ['Educación General'],
      description: 'Requisito de Español, primera parte.',
    },
    {
      code: 'ESCR-1102',
      name: 'Escritura Universitaria II',
      credits: 2,
      prereq: ['ESCR-1101'],
      coreq: [],
      semester: null,
      generalEducationTag: 'espanol-escritura',
      category: ['Educación General'],
      description: 'Requisito de Español, segunda parte.',
    },
    {
      code: 'DERE-1300',
      name: 'Constitución y Democracia',
      credits: 3,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'constitucion-democracia',
      category: ['Educación General'],
      description: 'Requisito de grado obligatorio para todo estudiante de pregrado, excepto Derecho.',
    },
    {
      code: 'RLEC',
      name: 'Requisito Lectura Inglés',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'idioma-lectura-ingles',
      category: ['Educación General'],
      description: 'Marcador administrativo: debe cumplirse antes de completar 80 créditos aprobados.',
    },
    {
      code: 'LENG-3999',
      name: 'Requisito de Idiomas',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'idioma-dominio',
      category: ['Educación General'],
      description: 'Marcador administrativo del requisito de dominio de una lengua extranjera.',
    },
  ],
}