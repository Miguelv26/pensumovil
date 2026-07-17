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
  },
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