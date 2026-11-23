/**
 * Registro de configuracion de rulesets por carrera.
 *
 * Define de forma centralizada y declarativa las politicas curriculares de cada ruleset.
 * Esto elimina logica hardcodeada en curriculumConfig.ts y facilita agregar
 * nuevos rulesets para nuevas carreras.
 *
 * Estructura:
 * {
 *   ruleset-id: {
 *     creditCapPolicy: {...}
 *     helpPanelId: 'panel-id'
 *   }
 * }
 *
 * Uso: en curriculumConfig.ts, consultar politicas desde este registro en lugar de hardcodear.
 */

import type {
  AcademicBehaviorConfig,
  CBUIdentificationConfig,
  CreditCapPolicy,
  OptionalCoursesIdentificationConfig,
  ReverseHomologationBehaviorConfig,
} from '@/lib/types'

export type CareerRulesetConfig = {
  creditCapPolicy: CreditCapPolicy
  cbuIdentification?: CBUIdentificationConfig
  helpPanelId: string | null
  academicBehavior?: AcademicBehaviorConfig
  optionalCoursesIdentification?: OptionalCoursesIdentificationConfig
  reverseHomologationBehavior?: ReverseHomologationBehaviorConfig
  // Mapa opcional de área (Course.category) -> colores de acento para el panel de "Áreas" del
  // mapa de cursos. La clave se compara normalizada (sin tildes, minúsculas — ver
  // lib/courseAccents.ts resolveAreaAccentKey) contra el/los category del curso.
  areaAccents?: Record<string, { border: string; bg: string; text: string }>
}

/**
 * Configuracion comun de las carreras 2026-20 fuera de Ingenieria. Usan el tope normativo de creditos de pregrado
 * y los codigos de marcador unificados (CBU-LIBRE-n, CLE-n, EP-n, ELEC-CIEN-n, ...).
 * Solo cambia el total de creditos de cada vista (y el tope, si el plan oficial lo excede).
 */
function standardCareerRuleset(totalCredits: number, creditCapPolicy?: CreditCapPolicy): CareerRulesetConfig {
  return {
    creditCapPolicy: creditCapPolicy ?? {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU', 'CBCC'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
  }
}

/**
 * Registro de politicas y configuraciones curriculares por ruleset.
 * Agrega aqui nuevos rulesets al introducir nuevas carreras.
 */
export const careerRulesetConfigRegistry: Record<string, CareerRulesetConfig> = {
  // Curriculo ISIS antiguo (pre-2025-2)
  'isis-old': {
    creditCapPolicy: {
      kind: 'none',
      defaultMaxCreditsPerSemester: 20,
      maxCreditsPerSemesterWithApproval: 25,
    },
    cbuIdentification: {
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: 'isis-old',
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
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
    },
  },

  // Curriculo ISIS 2025-2 (reformado)
  'isis-2025': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU', 'CBCC', 'CBCO', 'CBCA', 'CBPC'],
      allowLegacyCBUPrefixFallback: false,
    },
    helpPanelId: 'isis-2025-reformed',
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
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
    },
  },

  // Curriculo ISIS 2026-2 (reformado, con equivalencias de areas)
  'isis-2026-2': {
    creditCapPolicy: {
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
    },
    // Nomenclatura oficial vigente desde 2026-20: CBUC (Colombia), CBUH (Cultura, Artes y
    // Humanidades), CBUT (Ciencia, Tecnología y Sociedad). Se mantiene 'CBU' para los 2
    // cursos de libre elección de área (CBU1-XXXX / CBU2-XXXX).
    cbuIdentification: {
      codePrefixes: ['CBU', 'CBUC', 'CBUH', 'CBUT'],
      allowLegacyCBUPrefixFallback: false,
    },
    helpPanelId: 'isis-2025-reformed',
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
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
    },
  },

  // IQUI 2021 (no reformado)
  'iqui-2021': {
    creditCapPolicy: {
      kind: 'none',
      defaultMaxCreditsPerSemester: 20,
      maxCreditsPerSemesterWithApproval: 25,
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 0,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
  },

  // IQUI 2025 (reformado, ingreso con precalculo)
  'iqui-2025-precalculo': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 0,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
  },

  // IQUI 2025 (reformado, ingreso con diferencial)
  'iqui-2025-diferencial': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 0,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
  },

  // IQUI 2026 (reformado, ingreso con precalculo)
  'iqui-2026-precalculo': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 0,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
  },

  // IQUI 2026 (reformado, ingreso con diferencial)
  'iqui-2026-diferencial': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 0,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
  },

  // ICYA 2026 (reformado, Ingenieria Civil)
  'civil-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'educacion general': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
      'ciencias y matematicas': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
      'fundamentos de ingenieria': { border: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
      'especificas ingenieria civil': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'electivas de profundizacion': { border: '#7e22ce', bg: '#f3e8ff', text: '#581c87' },
      'ruta formativa': { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
    },
  },

  // ICYA 2026 (reformado, Ingenieria Ambiental)
  'ambiental-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'educacion general': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
      'ciencias y matematicas': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
      'fundamentos de ingenieria': { border: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
      'especificas ingenieria ambiental': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'electivas de profundizacion': { border: '#7e22ce', bg: '#f3e8ff', text: '#581c87' },
      'ruta formativa': { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
    },
  },

  // iind 2026 (reformado, Ingenieria Industrial)
  'iind-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'ciclo de proyectos': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
      'ciencias basicas': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
      'electivas': { border: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
      'formacion integral': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'fundamentos de ingenieria e ingenieria industrial': { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
      'nucleo de ingenieria industrial': { border: '#0d9488', bg: '#ccfbf1', text: '#115e59' },
      'requisitos': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
    },
  },

  // ibio 2026 (reformado, Ingenieria Biomedica)
  'ibio-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'ciencias basicas': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'formacion integral': { border: '#22c55e', bg: '#dcfce7', text: '#166534' },
      'fundamentos de ingenieria': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
      'proyectos': { border: '#374151', bg: '#e5e7eb', text: '#111827' },
      'core en ingenieria biomedica': { border: '#0d9488', bg: '#ccfbf1', text: '#115e59' },
      'profundizacion en ingenieria biomedica': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
    },
  },

  // iele 2026 (reformado, Ingenieria Electrica)
  'iele-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'ciclo terminal': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
      'ciclo de ciencias y matematicas': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
      'educacion general': { border: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
      'fundamentos especificos': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'fundamentos transversales iee': { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
      'fundamentos de ingenieria': { border: '#0d9488', bg: '#ccfbf1', text: '#115e59' },
      'proyectos': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
    },
  },

  // ielc 2026 (reformado, Ingenieria Electronica)
  'ielc-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'ciclo terminal': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
      'ciclo de ciencias y matematicas': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
      'educacion general': { border: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
      'fundamentos especificos': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'fundamentos transversales iee': { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
      'fundamentos de ingenieria': { border: '#0d9488', bg: '#ccfbf1', text: '#115e59' },
      'proyectos': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
    },
  },


  // imec 2026 (reformado, Ingenieria Mecanica)
  'imec-2026': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'ciencias basicas y matematicas': { border: '#ca8a04', bg: '#fef9c3', text: '#713f12' },
      'fundamentos de ingenieria': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
      'cursos taller': { border: '#6b7280', bg: '#f3f4f6', text: '#374151' },
      'fundamentos de ingenieria mecanica': { border: '#0891b2', bg: '#cffafe', text: '#164e63' },
      'ciclo profesional electivo': { border: '#d97706', bg: '#ffedd5', text: '#9a3412' },
      'ciclo profesional': { border: '#ea580c', bg: '#fed7aa', text: '#7c2d12' },
      'ciclo de proyectos': { border: '#991b1b', bg: '#fee2e2', text: '#7f1d1d' },
      'educacion general': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
    },
  },

  // imec 2026-precalculo (reformado, Ingenieria Mecanica, ingreso con precalculo)
  'imec-2026-precalculo': {
    creditCapPolicy: {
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
    },
    cbuIdentification: {
      codePrefixes: ['CBU'],
      allowLegacyCBUPrefixFallback: true,
    },
    helpPanelId: null,
    academicBehavior: {
      totalCredits: 134,
      freeMoveCodePrefixes: ['CBU', 'CLE', 'ELEC'],
      freeMoveCodeIncludes: ['CONSTITUCIÓN', 'XXXX'],
      semesterCompletionIncludeCodePrefixes: ['ELEC'],
    },
    optionalCoursesIdentification: {
      cleCodePrefixes: ['CLE-'],
      professionalElectiveCodePrefixes: ['ELEC-PROF-', 'EP-'],
      scientificElectiveCodePrefixes: ['ELEC-CIEN-'],
    },
    reverseHomologationBehavior: {
      wildcardRules: {},
    },
    areaAccents: {
      'ciencias basicas y matematicas': { border: '#ca8a04', bg: '#fef9c3', text: '#713f12' },
      'fundamentos de ingenieria': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
      'cursos taller': { border: '#6b7280', bg: '#f3f4f6', text: '#374151' },
      'fundamentos de ingenieria mecanica': { border: '#0891b2', bg: '#cffafe', text: '#164e63' },
      'ciclo profesional electivo': { border: '#d97706', bg: '#ffedd5', text: '#9a3412' },
      'ciclo profesional': { border: '#ea580c', bg: '#fed7aa', text: '#7c2d12' },
      'ciclo de proyectos': { border: '#991b1b', bg: '#fee2e2', text: '#7f1d1d' },
      'educacion general': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
    },
  },

  // Doble titulacion Ingenieria Electrica + Electronica (9 semestres, 149 creditos). Mismas areas
  // que IELE e IELC.
  'iele-ielc-doble-2026': {
    ...standardCareerRuleset(149),
    areaAccents: {
      'ciclo terminal': { border: '#2563eb', bg: '#dbeafe', text: '#1e3a8a' },
      'ciclo de ciencias y matematicas': { border: '#16a34a', bg: '#dcfce7', text: '#14532d' },
      'educacion general': { border: '#8b5cf6', bg: '#ede9fe', text: '#5b21b6' },
      'fundamentos especificos': { border: '#f97316', bg: '#ffedd5', text: '#9a3412' },
      'fundamentos transversales iee': { border: '#dc2626', bg: '#fee2e2', text: '#991b1b' },
      'fundamentos de ingenieria': { border: '#0d9488', bg: '#ccfbf1', text: '#115e59' },
      'proyectos': { border: '#db2777', bg: '#fce7f3', text: '#9d174d' },
    },
  },

  // Carreras 2026-20 fuera de Ingenieria (ver standardCareerRuleset)
  'administracion-2026': standardCareerRuleset(134),
  'economia-2026-alt1': standardCareerRuleset(128),
  'economia-2026-alt2': standardCareerRuleset(132),
  'biologia-2026': standardCareerRuleset(130),
  'fisica-2026': standardCareerRuleset(128),
  'geociencias-2026': standardCareerRuleset(132),
  'matematicas-2026': standardCareerRuleset(125),
  'microbiologia-2026': standardCareerRuleset(130),
  'quimica-2026': standardCareerRuleset(130),
  // Medicina: el plan oficial sugiere semestres de hasta 27 creditos, por encima del tope normativo
  // 16/18. El tope se dimensiona al plan para que el mapa no marque el propio pensum como invalido;
  // falta confirmar el tope real de la facultad.
  'medicina-2026': standardCareerRuleset(251, {
    kind: 'none',
    defaultMaxCreditsPerSemester: 27,
    maxCreditsPerSemesterWithApproval: 27,
  }),
  'arquitectura-2026': standardCareerRuleset(153),
  'diseno-2026': standardCareerRuleset(129),
  'arte-2026': standardCareerRuleset(123),
  'historia-del-arte-2026': standardCareerRuleset(128),
  'literatura-2026': standardCareerRuleset(132),
  'musica-general': standardCareerRuleset(145),
  'musica-canto': standardCareerRuleset(144),
  'musica-canto-secundario': standardCareerRuleset(144),
  'musica-composicion': standardCareerRuleset(144),
  'musica-composicion-secundaria': standardCareerRuleset(144),
  'musica-composicion-cine-y-medios': standardCareerRuleset(144),
  'musica-composicion-medios-electronicos': standardCareerRuleset(148),
  'musica-composicion-popular': standardCareerRuleset(144),
  'musica-instrumento-clasico': standardCareerRuleset(141),
  'musica-instrumento-clasico-secundaria': standardCareerRuleset(144),
  'musica-instrumento-popular': standardCareerRuleset(145),
  'musica-instrumento-popular-secundaria': standardCareerRuleset(144),
  'musica-piano-solista': standardCareerRuleset(144),
  'musica-piano-colaborativo': standardCareerRuleset(144),
  'musica-produccion-audio': standardCareerRuleset(144),
  'musica-produccion-audio-secundaria': standardCareerRuleset(144),
  'musica-produccion-musical': standardCareerRuleset(144),
  'musica-produccion-musical-secundaria': standardCareerRuleset(144),
  'narrativas-digitales-2026': standardCareerRuleset(123),
  'data-2026': standardCareerRuleset(124),
  'derecho-2026': standardCareerRuleset(159),
  'antropologia-2026': standardCareerRuleset(120),
  'ciencia-politica-2026': standardCareerRuleset(120),
  'estudios-globales-2026': standardCareerRuleset(121),
  'filosofia-2026': standardCareerRuleset(123),
  'historia-2026': standardCareerRuleset(120),
  'lenguas-y-cultura-frances-estudios-culturales': standardCareerRuleset(128),
  'lenguas-y-cultura-frances-pedagogia': standardCareerRuleset(128),
  'lenguas-y-cultura-aleman-estudios-culturales': standardCareerRuleset(128),
  'lenguas-y-cultura-aleman-pedagogia': standardCareerRuleset(128),
  'lenguas-y-cultura-ingles-estudios-culturales': standardCareerRuleset(128),
  'lenguas-y-cultura-ingles-pedagogia': standardCareerRuleset(128),
  'psicologia-2026': standardCareerRuleset(136),
  'licenciatura-artes-2026': standardCareerRuleset(123),
  'licenciatura-biologia-2026': standardCareerRuleset(124),
  'licenciatura-educacion-infantil-2026': standardCareerRuleset(123),
  'licenciatura-espanol-filologia-2026': standardCareerRuleset(123),
  'licenciatura-filosofia-2026': standardCareerRuleset(122),
  'licenciatura-fisica-2026': standardCareerRuleset(125),
  'licenciatura-historia-2026': standardCareerRuleset(123),
  'licenciatura-matematicas-2026': standardCareerRuleset(125),
  'licenciatura-quimica-2026': standardCareerRuleset(125),
}

/**
 * Obtiene la configuracion de un ruleset especifico.
 * Lanza error si el ruleset no esta registrado (fail-fast para detectar bugs).
 */
export function getCareerRulesetConfig(ruleset: string): CareerRulesetConfig {
  const config = careerRulesetConfigRegistry[ruleset]
  if (!config) {
    throw new Error(
      `Ruleset not registered: "${ruleset}". Add it to careerRulesetConfigRegistry before using.`
    )
  }
  return config
}

/**
 * Busqueda segura con fallback.
 * Devuelve undefined si el ruleset no existe (degradacion elegante).
 */
export function tryGetCareerRulesetConfig(ruleset: string | undefined): CareerRulesetConfig | undefined {
  if (!ruleset) return undefined
  return careerRulesetConfigRegistry[ruleset]
}