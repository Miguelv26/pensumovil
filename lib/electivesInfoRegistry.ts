import type { CurriculumRuleset } from '@/lib/types'
import { getGeneralEducationComplianceOptions } from '@/lib/generaleducationrequirements'
import { TRANSITION_OFFICIAL_URL } from '@/lib/generalEducationTransition'

type LinkContent = {
  label: string
  url: string
}

type SimpleSection = {
  title: string
  description: string
  link: LinkContent
}

type CleSection = {
  title: string
  intro: string
  bullets: string[]
  link: LinkContent
}

type CbuCommunicationSection = {
  title: string
  paragraphs: string[]
  note: string
  link?: LinkContent
}

type ExtracreditationSection = {
  title: string
  intro: string
  reformedRule: string
  oldRule: string
  note: string
}

type IntersemestralSection = {
  title: string
  description: string
  plannerNote: string
  link: LinkContent
}

type TipoEpsilonSection = {
  title: string
  requirements: string[]
  requirementNote: string
  importantNote?: string
  tipoEDescription: string
  tipoEExample: string
  tipoEpsilonDescription: string
  tipoEpsilonExample: string
  link: LinkContent
}

export type ElectivesInfoContent = {
  modalTitle: string
  professionalElectives: SimpleSection
  scientificElectives: SimpleSection
  cle: CleSection
  cbuCommunication?: CbuCommunicationSection
  extracreditation: ExtracreditationSection
  intersemestral: IntersemestralSection
  tipoEpsilon?: TipoEpsilonSection
  // Solo pensums anteriores a 2026-20: desde 2026-20 ya no se exige la Prueba de Logro de Español.
  pruebaLogroEspanol?: SimpleSection
}

const baseContent = {
  modalTitle: 'Información sobre el pensum y electivas',
  professionalElectives: {
    title: 'Electivas Profesionales',
    description:
      'Cursos de maestría que profundizan en áreas específicas de Ingeniería de Sistemas y Computación.',
    link: {
      label: 'Ver electivas profesionales',
      url: 'https://sistemas.uniandes.edu.co/es/isis-activos/electivas/profesionales',
    },
  },
  scientificElectives: {
    title: 'Electivas Científicas e Ingeniería',
    description:
      'Cursos de ciencias básicas e ingeniería que complementan tu formación técnica.',
    link: {
      label: 'Ver electivas científicas',
      url: 'https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas',
    },
  },
  cle: {
    title: 'CLE - Créditos de Libre Elección',
    intro:
      'Mínimo 6 créditos libres que puedes escoger de cualquier unidad académica según tus intereses.',
    bullets: [
      'Cualquier curso de la Universidad (si cumples prerrequisitos)',
      'Cursos de inglés cuentan como CLE',
      '3 deportes = 1 CLE',
      'Pueden usarse para opciones, dobles programas o áreas extracurriculares',
    ],
    link: {
      label: 'Más información sobre CLE',
      url: 'https://uniandes.smartcatalogiq.com/es-es/2025/catalogo/educacion-general/creditos-de-libre-eleccion/',
    },
  },
  extracreditation: {
    title: 'Extracreditación',
    intro: '¿Por qué cambia el límite de créditos entre pensum?',
    reformedRule:
      'Programas reformados: El tope depende del semestre matriculado. Referencia usada por el planificador: 16 (1°), 18 (2°), 18 (3°+) y hasta 21 solo con aprobación de extracreditación.',
    oldRule:
      'Programas no reformados: Estos topes normativos de 16/18/21 no aplican; para Ingeniería de Sistemas antiguo se usa un tope de 20 créditos por defecto, y hasta 25 solo con condición de promedio habilitada.',
    note:
      'En el planificador: el límite al mover materias es el máximo con extracreditación (21 en programas reformados, 25 en no reformados), y un semestre que pasa el tope normal muestra un aviso de que solo es válido si estás extracreditado. No calcula tu promedio ni hace validaciones oficiales.',
  },
  intersemestral: {
    title: 'Intersemestrales',
    description:
      'Los cursos intersemestrales son espacios académicos ofrecidos durante los periodos intermedios entre semestres regulares. Están diseñados para estudiantes que deseen adelantar o nivelar materias, optimizando el tiempo disponible y facilitando la continuidad de su proceso formativo.',
    plannerNote:
      'En el planificador: Puedes marcar cualquier semestre como Intersemestral haciendo clic en su título. Esto cambiará su color a esmeralda y ajustará la numeración automáticamente.',
    link: {
      label: 'Más información sobre intersemestrales',
      url: 'https://sistemas.uniandes.edu.co/es/isis-activos/oferta-cursos',
    },
  },
}

// Requisito de Español de los pensums anteriores a 2026-20. No lo cumplen Escritura Universitaria
// ni Pensar, Comunicar y Colaborar (CCOM-1100): es este examen. Va solo en los rulesets antiguos.
const pruebaLogroEspanol: SimpleSection = {
  title: 'Prueba de Logro de Español',
  description:
    'Requisito de Español de los pensums anteriores a 2026-20: examen diagnóstico de salida de español que debes presentar antes de completar 85 créditos aprobados. No lo cumplen los cursos de Escritura Universitaria ni Pensar, Comunicar y Colaborar. No es un curso de malla: es un trámite que se gestiona directamente con el registro, independiente del pénsum.',
  link: {
    label: 'Ver requisitos de pregrado en el registro',
    url: 'https://registroapps.uniandes.edu.co/RequisitosPregrado/Inicio.php',
  },
}

const tipoEpsilonWithoutImportant: TipoEpsilonSection = {
  title: 'Cursos Tipo E y Cursos Tipo Épsilon',
  requirements: [
    'Obligatorio: Mínimo 2 cursos tipo E',
    'Obligatorio: Mínimo 2 créditos en curso(s) tipo Épsilon',
  ],
  requirementNote:
    'El planificador no puede verificarlos con el mapa: si te aplican, los marcas tú con las casillas de Requisitos de grado.',
  tipoEDescription:
    'Cursos que incorporan la producción de textos en los objetivos pedagógicos. Los textos forman parte explícita de la metodología y son el centro del proceso de evaluación. Su objetivo es que mejores tus competencias analítica, reflexiva, argumentativa y de pensamiento crítico.',
  tipoEExample:
    'Ejemplo: TI en las Organizaciones cuenta como Tipo E para estudiantes del pensum antiguo que lograron verla.',
  tipoEpsilonDescription:
    'Cursos de cualquier disciplina que incluyen al menos un objetivo de formación ética de manera explícita en el programa. Estos cursos presentan actividades de enseñanza y aprendizaje orientadas al desarrollo del objetivo de formación ética, que será evaluada en el logro de dicho objetivo.',
  tipoEpsilonExample:
    'Ejemplo: Introducción a la Programación cuenta como Tipo Épsilon para ambos pensum.',
  link: {
    label: 'Revisa la oferta de cursos',
    url: 'https://ofertadecursos.uniandes.edu.co',
  },
}

// Transicion 2026-20 para pensums anteriores (las mismas reglas que calcula
// lib/generalEducationTransition.ts y muestra la seccion "Transicion 2026-20" del progreso).
const transitionCbuCommunication: CbuCommunicationSection = {
  title: 'Transición 2026-20: CBU y comunicación',
  paragraphs: [
    'Si iniciaste antes de 2026-20, para graduarte necesitas: (1) Escritura Universitaria I y II, o el nuevo curso Pensar, Comunicar y Colaborar (3 créditos); (2) el curso común de Colombia, en su versión de 2 o 3 créditos; (3) al menos 5 CBU, contando el común de Colombia; (4) al menos 12 créditos en CBU, contando el común de Colombia; y (5) CBU en al menos 2 áreas diferentes, sin contar el común de Colombia.',
    'Además debes sumar al menos 14 créditos entre CBU y CLE adicional, sin importar tu curso de comunicación (así lo calcula el quiz oficial; la infografía lo resume como 18 créditos entre comunicación y CBU). Si con los CBU no llegas, completas 1 o 2 créditos adicionales de CLE, aparte de los CLE de tu programa.',
    'Las áreas cambiaron: los CBU antiguos (2 créditos, hasta 2026-10) son de Cultura, Artes y Humanidades (CBCA), Pensamiento Científico (CBPC) o Colombia (CBCO); los nuevos (3 créditos, desde 2026-20) son de Culturas, Artes y Humanidades (CBUH) o Ciencia, Tecnología y Sociedad (CBUT), y Colombia deja de ser un área.',
    'Escritura Universitaria II y el común de Colombia de 2 créditos (CBCC-1177) solo se pueden ver en 2026-19 o 2026-20; después se cumplen con Pensar, Comunicar y Colaborar y con el nuevo común de Colombia de 3 créditos (desde 2027-10).',
    'En este planificador, al marcar un CBU indicas con qué curso lo cumpliste; la sección "Transición 2026-20" de Requisitos de grado calcula tu caso, y el mapa ajusta los CBU, la escritura y el CLE adicional que te faltan.',
  ],
  note:
    'Nota: esta guía es informativa y puede tener excepciones por programa. La verificación oficial la hace Registro con la normativa institucional.',
  link: {
    label: 'Ver la transición en Educación General',
    url: TRANSITION_OFFICIAL_URL,
  },
}

const newCbuCommunication: CbuCommunicationSection = {
  title: 'CBU y requisito de comunicación',
  paragraphs: [
    'Desde 2026-20 el CBU son 5 cursos de 3 créditos (15 créditos): el común de Colombia, uno de Cultura, Artes y Humanidades, uno de Ciencia, Tecnología y Sociedad y dos de libre elección.',
    'El requisito de comunicación se cumple con Pensar, Comunicar y Colaborar (CCOM-1100), que aparece en los prerrequisitos del mapa.',
  ],
  note:
    'Nota: esta guía es informativa; las validaciones oficiales dependen de la normativa y la revisión académica institucional.',
}

// Pensums anteriores a 2026-20: tipo E y Epsilon solo si tenia 100+ creditos al iniciar 2026-20.
const transitionTipoEpsilon: TipoEpsilonSection = {
  ...tipoEpsilonWithoutImportant,
  importantNote:
    'Solo te aplica si tenías al menos 100 créditos aprobados al iniciar 2026-20. Puedes indicarlo en la sección "Transición 2026-20" de Requisitos de grado.',
  link: {
    label: 'Ver la transición en Educación General',
    url: TRANSITION_OFFICIAL_URL,
  },
}

const newTipoEpsilon: TipoEpsilonSection = {
  ...tipoEpsilonWithoutImportant,
  importantNote:
    'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
}

// Contenido por modelo de CBU: todo ruleset queda cubierto con solo registrarse en
// CAREER_GENERAL_EDUCATION_COMPLIANCE (lib/generaleducationrequirements.ts).
const legacyContent: ElectivesInfoContent = {
  ...baseContent,
  pruebaLogroEspanol,
  cbuCommunication: transitionCbuCommunication,
  tipoEpsilon: transitionTipoEpsilon,
}

const newContent: ElectivesInfoContent = {
  ...baseContent,
  cbuCommunication: newCbuCommunication,
  tipoEpsilon: newTipoEpsilon,
}

// Ajustes propios de un ruleset sobre el contenido de su modelo (vacio por ahora).
const rulesetOverrides: Record<string, Partial<ElectivesInfoContent>> = {}

export function getElectivesInfoContent(ruleset: CurriculumRuleset | undefined): ElectivesInfoContent {
  const options = getGeneralEducationComplianceOptions(ruleset)
  // Sin registro (ruleset desconocido) se asume pensum antiguo, como antes.
  const base = !options || options.cbuModel === 'legacy-pre-2026-2' ? legacyContent : newContent
  const overrides = ruleset ? rulesetOverrides[ruleset] : undefined
  return overrides ? { ...base, ...overrides } : base
}
