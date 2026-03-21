/**
 * Career Ruleset Configuration Registry
 *
 * Centralized, declarative definition of curriculum policies for each ruleset.
 * This removes hardcoded logic from curriculumConfig.ts and makes it trivial to add
 * new rulesets for new careers.
 *
 * Structure:
 * {
 *   ruleset-id: {
 *     creditCapPolicy: {...}
 *     cbuValidationRule?: {...}
 *     helpPanelId: 'panel-id'
 *   }
 * }
 *
 * Usage: In curriculumConfig.ts, lookup policies from this registry instead of hardcoding.
 */

import type {
  AcademicBehaviorConfig,
  CBUIdentificationConfig,
  CBUValidationRule,
  CreditCapPolicy,
  OptionalCoursesIdentificationConfig,
  ReverseHomologationBehaviorConfig,
} from '@/lib/types'

export type CareerRulesetConfig = {
  creditCapPolicy: CreditCapPolicy
  cbuValidationRule?: CBUValidationRule
  cbuIdentification?: CBUIdentificationConfig
  helpPanelId: string | null
  academicBehavior?: AcademicBehaviorConfig
  optionalCoursesIdentification?: OptionalCoursesIdentificationConfig
  reverseHomologationBehavior?: ReverseHomologationBehaviorConfig
}

/**
 * Registry of curriculum policies and configurations for each ruleset.
 * Add new rulesets here when introducing new careers.
 */
export const careerRulesetConfigRegistry: Record<string, CareerRulesetConfig> = {
  // ISIS old curriculum (pre-2025-2)
  'isis-old': {
    creditCapPolicy: {
      kind: 'none',
      defaultMaxCreditsPerSemester: 20,
      maxCreditsPerSemesterWithApproval: 25,
    },
    cbuValidationRule: undefined,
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

  // ISIS 2025-2 curriculum (reformed)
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
    cbuValidationRule: {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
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

  // ISIS 2026-2 curriculum (reformed, with area equivalencies)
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
    cbuValidationRule: {
      minCourses: 5,
      minCredits: 12,
      minAreas: 2,
      // Pensamiento Científico and CTS count as a single area
      equivalentAreas: [['Pensamiento Científico', 'Ciencia, Tecnología y Sociedad']],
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

  // Generic test curriculum (catalog-driven smoke path)
  'test-2024': {
    creditCapPolicy: {
      kind: 'none',
      defaultMaxCreditsPerSemester: 20,
      maxCreditsPerSemesterWithApproval: 25,
    },
    cbuValidationRule: undefined,
    cbuIdentification: {
      allowLegacyCBUPrefixFallback: false,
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
 * Get configuration for a specific ruleset.
 * Throws if ruleset is not registered (fail-fast for bugs).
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
 * Safe lookup with fallback.
 * Returns undefined if ruleset not found (graceful degradation).
 */
export function tryGetCareerRulesetConfig(ruleset: string | undefined): CareerRulesetConfig | undefined {
  if (!ruleset) return undefined
  return careerRulesetConfigRegistry[ruleset]
}
