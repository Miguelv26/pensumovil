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

import type { CBUValidationRule, CreditCapPolicy } from '@/lib/types'

export type CareerRulesetConfig = {
  creditCapPolicy: CreditCapPolicy
  cbuValidationRule?: CBUValidationRule
  helpPanelId: string | null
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
    helpPanelId: 'isis-old',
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
    helpPanelId: 'isis-2025-reformed',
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
    helpPanelId: 'isis-2025-reformed',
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
