import type { CurriculumRuleset } from '@/lib/types'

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
      'Nota: Este planificador no calcula promedio real ni validaciones académicas oficiales. Cuando el promedio no está disponible, la opción de 21 se maneja como aprobación manual explícita.',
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
    'Referencia informativa: este módulo no calcula automáticamente el cumplimiento de Tipo E/Épsilon.',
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

const electivesInfoRegistry: Record<string, ElectivesInfoContent> = {
  'isis-2025': {
    ...baseContent,
    pruebaLogroEspanol,
    cbuCommunication: {
      title: 'Transición CBU para cohortes anteriores a 2026-20',
      paragraphs: [
        'Si iniciaste antes de 2026-20, desde 2026-20 aplica la transición de Educación General para el componente CBU.',
        'Debes completar: (1) requisito de comunicación (Escritura I y II o curso nuevo de Pensar, Comunicar y Colaborar), (2) curso común de Colombia, y (3) al menos 5 CBU.',
        'Los CBU deben sumar al menos 12 créditos y cubrir mínimo 2 áreas diferentes, sin contar el curso común de Colombia.',
        'Si con lo anterior no alcanzas 18 créditos entre comunicación y CBU, debes completar créditos adicionales de CLE para llegar a 18.',
        'Regla especial de transición: si al iniciar 2026-20 ya tienes al menos 100 créditos aprobados, aplican requisitos tipo E y Épsilon definidos para esa transición.',
      ],
      note:
        'Nota: esta sección es informativa y puede tener excepciones por programa. La verificación oficial se realiza con normativa institucional y revisión académica.',
      link: {
        label: 'Ver reglamentación oficial de transición',
        url: 'https://registro.uniandes.edu.co/index.php/reglamentos-cursos/transicion-de-la-reforma-de-educacion-general',
      },
    },
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Aplica sin condición: ingresaste antes de 2026-20, así que este requisito te aplica completo (2 cursos tipo E y 2 créditos tipo Épsilon).',
    },
  },
  'isis-2026-2': {
    ...baseContent,
    cbuCommunication: {
      title: 'CBU y requisito de comunicación',
      paragraphs: [
        'Regla 2026-2 (CBU): mínimo 5 cursos, 12 créditos y 2 áreas.',
        'Para este plan, Pensamiento Científico y Ciencia, Tecnología y Sociedad se consideran áreas equivalentes para el conteo por áreas.',
        'Comunicación en 2026-2: se modela con el curso CCOM-1100 (Pensar, Comunicar y Colaborar) en prerrequisitos/correquisitos del mapa.',
      ],
      note:
        'Nota de transparencia: este modal explica reglas del pensum activo; las validaciones oficiales siempre dependen de la normativa y revisión académica institucional.',
    },
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
  'isis-old': {
    ...baseContent,
    pruebaLogroEspanol,
    cbuCommunication: {
      title: 'Transición CBU para cohortes anteriores a 2026-20',
      paragraphs: [
        'Si iniciaste antes de 2026-20, desde 2026-20 aplica la transición de Educación General para el componente CBU.',
        'Debes completar: (1) requisito de comunicación (Escritura I y II o curso nuevo de Pensar, Comunicar y Colaborar), (2) curso común de Colombia, y (3) al menos 5 CBU.',
        'Los CBU deben sumar al menos 12 créditos y cubrir mínimo 2 áreas diferentes, sin contar el curso común de Colombia.',
        'Si con lo anterior no alcanzas 18 créditos entre comunicación y CBU, debes completar créditos adicionales de CLE para llegar a 18.'
      ],
      note:
        'Nota: esta sección es informativa y puede tener excepciones por programa. La verificación oficial se realiza con normativa institucional y revisión académica.',
      link: {
        label: 'Ver reglamentación oficial de transición',
        url: 'https://registro.uniandes.edu.co/index.php/reglamentos-cursos/transicion-de-la-reforma-de-educacion-general',
      },
    },
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si tienes al menos 100 créditos aprobados al momento de iniciar el semestre 2026-2, debes cumplir esta regla. Si no alcanzas 100 créditos aprobados, no te aplica.',
    },
  },
  'legacy-default': {
    ...baseContent,
    pruebaLogroEspanol,
    cbuCommunication: {
      title: 'Transición CBU para cohortes anteriores a 2026-20',
      paragraphs: [
        'Si iniciaste antes de 2026-20, desde 2026-20 aplica la transición de Educación General para el componente CBU.',
        'Debes completar: (1) requisito de comunicación (Escritura I y II o curso nuevo de Pensar, Comunicar y Colaborar), (2) curso común de Colombia, y (3) al menos 5 CBU.',
        'Los CBU deben sumar al menos 12 créditos y cubrir mínimo 2 áreas diferentes, sin contar el curso común de Colombia.',
        'Si con lo anterior no alcanzas 18 créditos entre comunicación y CBU, debes completar créditos adicionales de CLE para llegar a 18.',
      ],
      note:
        'Nota: esta sección es informativa y puede tener excepciones por programa. La verificación oficial se realiza con normativa institucional y revisión académica.',
      link: {
        label: 'Ver reglamentación oficial de transición',
        url: 'https://registro.uniandes.edu.co/index.php/reglamentos-cursos/transicion-de-la-reforma-de-educacion-general',
      },
    },
    tipoEpsilon: tipoEpsilonWithoutImportant,
  },
  // IQUI legacy (pre-2026-2): mismo tratamiento que isis-2025 -- aplica sin condicion, porque
  // todo estudiante de estos rulesets ingreso antes de 2026-20.
  'iqui-2021': {
    ...baseContent,
    pruebaLogroEspanol,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Aplica sin condición: ingresaste antes de 2026-20, así que este requisito te aplica completo (2 cursos tipo E y 2 créditos tipo Épsilon).',
    },
  },
  'iqui-2025-diferencial': {
    ...baseContent,
    pruebaLogroEspanol,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Aplica sin condición: ingresaste antes de 2026-20, así que este requisito te aplica completo (2 cursos tipo E y 2 créditos tipo Épsilon).',
    },
  },
  'iqui-2025-precalculo': {
    ...baseContent,
    pruebaLogroEspanol,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Aplica sin condición: ingresaste antes de 2026-20, así que este requisito te aplica completo (2 cursos tipo E y 2 créditos tipo Épsilon).',
    },
  },
  // IQUI nuevo (2026-2 en adelante): mismo tratamiento que isis-2026-2 -- no aplica a quien
  // ingresa directo en 2026-20, solo a transicion con >=100 creditos aprobados.
  'iqui-2026-diferencial': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
  'iqui-2026-precalculo': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
  'civil-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
  'ambiental-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
  'iind-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
  'ibio-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },  
    'iele-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
    'ielc-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
    'imec-2026': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
    'imec-2026-precalculo': {
    ...baseContent,
    tipoEpsilon: {
      ...tipoEpsilonWithoutImportant,
      importantNote:
        'Si ingresaste directamente en 2026-20, este requisito NO te aplica. Solo aplica si transicionaste desde un pénsum anterior y tenías al menos 100 créditos aprobados al iniciar 2026-20.',
    },
  },
}

export function getElectivesInfoContent(ruleset: CurriculumRuleset | undefined): ElectivesInfoContent {
  if (!ruleset) return electivesInfoRegistry['legacy-default']
  return electivesInfoRegistry[ruleset] ?? electivesInfoRegistry['legacy-default']
}