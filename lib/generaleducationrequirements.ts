/**
 * Fuente unica de verdad de los 7 requisitos de grado transversales que aplican a
 * TODO estudiante de pregrado de Uniandes, sin importar facultad o carrera:
 *
 *   1. CBU (Ciclo Basico Uniandino)
 *   2. Español (Escritura / Pensar-Comunicar-Colaborar + Tipo E en transicion)
 *   3. Constitucion y Democracia (exento solo para Derecho)
 *   4. Formacion Etica (2 creditos tipo Epsilon)
 *   5. Idioma extranjero: Lectura en Ingles (antes de 80 creditos)
 *   6. Idioma extranjero: Dominio de una lengua extranjera
 *   7. Prueba de Logro de Español (antes de 85 creditos)
 *   8. CLE (Cursos de Libre Eleccion), minimo 6 creditos
 *
 * Fuente: https://registroapps.uniandes.edu.co/RequisitosPregrado/Inicio.php
 * (consultar tambien https://educaciongeneral.uniandes.edu.co para el detalle del CBU).
 *
 * IMPORTANTE: este modulo es la referencia que usa el test de auditoria
 * (lib/__tests__/generalEducationCompliance.test.ts). Cualquier carrera nueva que se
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

export type GeneralEducationIssue = {
  requirement:
    | 'cbu'
    | 'espanol'
    | 'constitucion'
    | 'formacion-etica'
    | 'idioma-lectura'
    | 'idioma-dominio'
    | 'prueba-logro'
    | 'cle'
  severity: GeneralEducationIssueSeverity
  message: string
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

/**
 * Audita un dataset de cursos contra los 7 requisitos de grado transversales.
 * No lanza excepciones: devuelve la lista de incumplimientos encontrados para que el
 * caller (test, script de validacion, UI de checklist futura) decida que hacer con ellos.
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
  const cbuTotalCredits = cbuRule.areaTags.reduce((sum, tag) => sum + creditsByTag(courses, tag), 0)
  if (cbuTotalCredits !== cbuRule.totalCredits) {
    issues.push({
      requirement: 'cbu',
      severity: 'error',
      message: `CBU: se esperaban ${cbuRule.totalCredits} créditos (modelo ${options.cbuModel}), se encontraron ${cbuTotalCredits}.`,
    })
  }
  for (const requiredTag of cbuRule.requiredTags) {
    if (!hasTag(courses, requiredTag)) {
      issues.push({
        requirement: 'cbu',
        severity: 'error',
        message: `CBU: falta un curso etiquetado '${requiredTag}'.`,
      })
    }
  }

  // 2. Español: Escritura I/II o Pensar-Comunicar-Colaborar.
  if (!hasTag(courses, 'espanol-escritura')) {
    issues.push({
      requirement: 'espanol',
      severity: 'error',
      message: "Español: falta un curso etiquetado 'espanol-escritura' (Escritura I/II o Pensar, Comunicar y Colaborar).",
    })
  }

  // 3. Constitucion y Democracia (exento solo Derecho).
  if (!options.constitucionExempt && !hasTag(courses, 'constitucion-democracia')) {
    issues.push({
      requirement: 'constitucion',
      severity: 'error',
      message: "Constitución y Democracia: falta un curso etiquetado 'constitucion-democracia' (o marcar constitucionExempt para Derecho).",
    })
  }

  // 4. Formacion Etica (2 creditos tipo Epsilon). Es un requisito administrativo/de oferta
  //    semestral, no un curso fijo de malla: se modela como marcador (0 creditos permitido).
  if (!hasTag(courses, 'formacion-etica')) {
    issues.push({
      requirement: 'formacion-etica',
      severity: 'warning',
      message: "Formación Ética: falta un marcador etiquetado 'formacion-etica' (2 créditos tipo Épsilon).",
    })
  }

  // 5. Idioma: lectura en ingles.
  if (!hasTag(courses, 'idioma-lectura-ingles')) {
    issues.push({
      requirement: 'idioma-lectura',
      severity: 'error',
      message: "Idioma: falta un marcador etiquetado 'idioma-lectura-ingles'.",
    })
  }

  // 6. Idioma: dominio de lengua extranjera.
  if (!hasTag(courses, 'idioma-dominio')) {
    issues.push({
      requirement: 'idioma-dominio',
      severity: 'error',
      message: "Idioma: falta un marcador etiquetado 'idioma-dominio'.",
    })
  }

  // 7. Prueba de Logro de Español. Igual que Formacion Etica: es un tramite, no un curso.
  if (!hasTag(courses, 'prueba-logro-espanol')) {
    issues.push({
      requirement: 'prueba-logro',
      severity: 'warning',
      message: "Prueba de Logro de Español: falta un marcador etiquetado 'prueba-logro-espanol'.",
    })
  }

  // 8. CLE: minimo 6 creditos.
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
}

/**
 * Plantilla lista para copiar/pegar al agregar una carrera nueva. Incluye los 8 elementos
 * (CBU x5, Español, Constitución, Idioma x2, Formación Ética, Prueba de Logro, CLE) con la
 * etiqueta generalEducationTag correcta. Los codigos de curso (CBUC-1101, DERE-1300, etc.)
 * son los oficiales de Uniandes y NO deberian cambiarse; los codigos "-XXXX" son electivas
 * de oferta variable y si pueden ajustarse si la carrera reusa un codigo propio.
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
      code: 'PCC-XXXX',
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
    {
      code: 'ETICA-9999',
      name: 'Formación Ética (Épsilon)',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'formacion-etica',
      category: ['Educación General'],
      description: 'Marcador administrativo: 2 créditos tipo Épsilon, de la oferta semestral de la Universidad.',
    },
    {
      code: 'LOGRO-ESP-9999',
      name: 'Prueba de Logro de Español',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'prueba-logro-espanol',
      category: ['Educación General'],
      description: 'Marcador administrativo: debe presentarse antes de completar 85 créditos aprobados.',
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
    {
      code: 'ETICA-9999',
      name: 'Formación Ética (Épsilon)',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'formacion-etica',
      category: ['Educación General'],
      description: 'Marcador administrativo: 2 créditos tipo Épsilon, de la oferta semestral de la Universidad.',
    },
    {
      code: 'LOGRO-ESP-9999',
      name: 'Prueba de Logro de Español',
      credits: 0,
      prereq: [],
      coreq: [],
      semester: null,
      generalEducationTag: 'prueba-logro-espanol',
      category: ['Educación General'],
      description: 'Marcador administrativo: debe presentarse antes de completar 85 créditos aprobados.',
    },
  ],
}