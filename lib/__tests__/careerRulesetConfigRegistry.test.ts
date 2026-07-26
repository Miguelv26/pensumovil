import { describe, expect, it } from 'vitest'

import {
  careerRulesetConfigRegistry,
  getCareerRulesetConfig,
  tryGetCareerRulesetConfig,
} from '@/lib/careerRulesetConfigRegistry'
import catalogData from '@/data/faculties/index.json'

describe('getCareerRulesetConfig', () => {
  it('returns the registered config for a known ruleset', () => {
    const config = getCareerRulesetConfig('isis-2025')

    expect(config.creditCapPolicy.kind).toBe('normative')
    expect(config.helpPanelId).toBe('isis-2025-reformed')
    expect(config.cbuIdentification?.codePrefixes).toContain('CBU')
  })

  it('throws a descriptive error for an unregistered ruleset', () => {
    expect(() => getCareerRulesetConfig('ruleset-que-no-existe')).toThrow(
      /Ruleset not registered: "ruleset-que-no-existe"/
    )
  })
})

describe('tryGetCareerRulesetConfig', () => {
  it('returns the config for a known ruleset', () => {
    expect(tryGetCareerRulesetConfig('iqui-2021')?.creditCapPolicy.kind).toBe('none')
  })

  it('returns undefined instead of throwing for an unknown or missing ruleset', () => {
    expect(tryGetCareerRulesetConfig('ruleset-que-no-existe')).toBeUndefined()
    expect(tryGetCareerRulesetConfig(undefined)).toBeUndefined()
  })
})

describe('careerRulesetConfigRegistry shape', () => {
  const entries = Object.entries(careerRulesetConfigRegistry)

  it('gives every registered ruleset a valid creditCapPolicy', () => {
    for (const [rulesetId, config] of entries) {
      if (config.creditCapPolicy.kind === 'normative') {
        expect(config.creditCapPolicy.capsByEnrollmentSemester, rulesetId).toBeDefined()
        expect(config.creditCapPolicy.extracreditation, rulesetId).toBeDefined()
      } else if (config.creditCapPolicy.kind === 'none') {
        expect(config.creditCapPolicy.defaultMaxCreditsPerSemester, rulesetId).toBeGreaterThan(0)
        expect(config.creditCapPolicy.maxCreditsPerSemesterWithApproval, rulesetId).toBeGreaterThan(0)
      } else {
        throw new Error(`Unexpected creditCapPolicy.kind for ruleset "${rulesetId}"`)
      }
    }
  })

  it('gives every registered ruleset the optional-course identification prefixes it needs', () => {
    for (const [rulesetId, config] of entries) {
      expect(config.optionalCoursesIdentification?.cleCodePrefixes.length, rulesetId).toBeGreaterThan(0)
      expect(config.optionalCoursesIdentification?.professionalElectiveCodePrefixes.length, rulesetId).toBeGreaterThan(0)
      expect(config.optionalCoursesIdentification?.scientificElectiveCodePrefixes.length, rulesetId).toBeGreaterThan(0)
    }
  })

  // Regresión directa del patrón "nueva carrera -> arreglo" visto en el historial del proyecto:
  // agregar una carrera al catálogo sin registrar su ruleset aquí solo fallaba en runtime,
  // al abrir esa vista (getCareerRulesetConfig lanza "Ruleset not registered").
  it('registers a config for every ruleset referenced by the real catalog', () => {
    const catalog = catalogData as {
      faculties: { careers: { views: { kind: string; ruleset?: string }[] }[] }[]
    }

    const rulesetsUsedByCatalog = new Set<string>()
    for (const faculty of catalog.faculties) {
      for (const career of faculty.careers) {
        for (const view of career.views) {
          if (view.kind === 'coursemap' && view.ruleset) {
            rulesetsUsedByCatalog.add(view.ruleset)
          }
        }
      }
    }

    const missing = [...rulesetsUsedByCatalog].filter(ruleset => !careerRulesetConfigRegistry[ruleset])
    expect(missing, `Catalog rulesets missing from careerRulesetConfigRegistry: ${missing.join(', ')}`).toEqual([])
  })
})
