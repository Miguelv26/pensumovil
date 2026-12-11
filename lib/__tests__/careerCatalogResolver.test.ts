import { describe, expect, it, vi } from 'vitest'

import {
  deriveRulesetFromView,
  getThreeHundredSeriesPattern,
  isReferenceCurriculumView,
  loadAllCoursesFromCatalog,
  loadCoursesDatasetDynamic,
  resolveCareersCareer,
  resolveCatalogRuleset,
  resolveCatalogView,
  resolveCatalogViewByFile,
  resolveCounterpartView,
  resolveDatasetPath,
  resolveElectivesFiles,
  resolveHomologationRules,
  resolveHomologationsView,
  resolveReferenceCurriculumView,
} from '@/lib/careerCatalogResolver'

describe('resolveCatalogView', () => {
  it('resolves a known coursemap view with its full metadata', () => {
    const view = resolveCatalogView('ingenieria', 'isis', '2025')

    expect(view).not.toBeNull()
    expect(view?.kind).toBe('coursemap')
    expect(view?.file).toBe('courses-isis-2025.json')
    expect(view?.ruleset).toBe('isis-2025')
    expect(view?.counterpartViewId).toBe('antiguo')
    expect(view?.homologationsViewId).toBe('homologaciones')
    expect(view?.isReferenceCurriculum).toBe(true)
  })

  it('returns null for an unknown faculty, career or view', () => {
    expect(resolveCatalogView('no-existe', 'isis', '2025')).toBeNull()
    expect(resolveCatalogView('ingenieria', 'no-existe', '2025')).toBeNull()
    expect(resolveCatalogView('ingenieria', 'isis', 'no-existe')).toBeNull()
  })
})

describe('resolveCatalogViewByFile', () => {
  it('resolves the same view found by id when looked up by its dataset filename', () => {
    const byId = resolveCatalogView('ingenieria', 'isis', 'antiguo')
    const byFile = resolveCatalogViewByFile('ingenieria', 'isis', 'courses-isis-old.json')

    expect(byFile).not.toBeNull()
    expect(byFile?.viewId).toBe(byId?.viewId)
  })

  it('returns null when the filename is not registered for that career', () => {
    expect(resolveCatalogViewByFile('ingenieria', 'isis', 'no-existe.json')).toBeNull()
  })
})

describe('resolveCareersCareer', () => {
  it('lists every view registered for a career', () => {
    const career = resolveCareersCareer('ingenieria', 'isis')

    expect(career).not.toBeNull()
    expect(career?.views.map(v => v.viewId).sort()).toEqual(['2025', '2025-precalculo', '2026', '2026-precalculo', 'antiguo', 'antiguo-precalculo', 'homologaciones'])
  })

  it('returns null for an unknown career', () => {
    expect(resolveCareersCareer('ingenieria', 'no-existe')).toBeNull()
  })
})

describe('deriveRulesetFromView', () => {
  it('returns the ruleset when present', () => {
    const view = resolveCatalogView('ingenieria', 'isis', '2025')
    expect(deriveRulesetFromView(view)).toBe('isis-2025')
  })

  it('returns undefined when the view has no ruleset or is null', () => {
    const homologations = resolveCatalogView('ingenieria', 'isis', 'homologaciones')
    expect(deriveRulesetFromView(homologations)).toBeUndefined()
    expect(deriveRulesetFromView(null)).toBeUndefined()
  })
})

describe('resolveCatalogRuleset', () => {
  it('returns the ruleset declared directly on a coursemap view', () => {
    expect(resolveCatalogRuleset('ingenieria', 'isis', '2025')).toBe('isis-2025')
    expect(resolveCatalogRuleset('ingenieria', 'isis', 'antiguo')).toBe('isis-old')
  })

  it('infers the ruleset for a homologations view from its linked reference coursemap', () => {
    // La vista "homologaciones" de ISIS no declara ruleset propio: lo infiere de la
    // vista "2025", que la referencia via homologationsViewId + isReferenceCurriculum.
    expect(resolveCatalogRuleset('ingenieria', 'isis', 'homologaciones')).toBe('isis-2025')
  })

  it('throws a descriptive error for an unknown view', () => {
    expect(() => resolveCatalogRuleset('ingenieria', 'isis', 'no-existe')).toThrow(
      /Catalog view not found: ingenieria\/isis\/no-existe/
    )
  })
})

describe('resolveCounterpartView', () => {
  it('resolves the counterpart declared in the catalog', () => {
    expect(resolveCounterpartView('ingenieria', 'isis', '2025')).toBe('antiguo')
    expect(resolveCounterpartView('ingenieria', 'isis', 'antiguo')).toBe('2025')
  })

  it('returns undefined when the view has no counterpart', () => {
    expect(resolveCounterpartView('ingenieria', 'isis', '2026')).toBeUndefined()
  })
})

describe('resolveHomologationsView', () => {
  it('resolves the linked homologations view for a coursemap', () => {
    const homologations = resolveHomologationsView('ingenieria', 'isis', '2025')
    expect(homologations?.viewId).toBe('homologaciones')
    expect(homologations?.kind).toBe('homologations')
  })

  it('returns null when the view has no homologationsViewId', () => {
    expect(resolveHomologationsView('ingenieria', 'iqui', '2021')).toBeNull()
  })
})

describe('resolveReferenceCurriculumView', () => {
  it('resolves the declared reference curriculum view', () => {
    const reference = resolveReferenceCurriculumView('ingenieria', 'isis', 'antiguo')
    expect(reference?.viewId).toBe('2025')
  })

  it('returns null when the view has no referenceCurriculumViewId', () => {
    expect(resolveReferenceCurriculumView('ingenieria', 'no-existe', '2025')).toBeNull()
  })
})

describe('isReferenceCurriculumView', () => {
  it('is true only for the view marked as reference curriculum', () => {
    expect(isReferenceCurriculumView(resolveCatalogView('ingenieria', 'isis', '2025'))).toBe(true)
    expect(isReferenceCurriculumView(resolveCatalogView('ingenieria', 'isis', '2026'))).toBe(false)
    expect(isReferenceCurriculumView(null)).toBe(false)
  })
})

describe('resolveDatasetPath', () => {
  it('builds the expected data path from catalog metadata', () => {
    expect(resolveDatasetPath('ingenieria', 'isis', '2025')).toBe(
      '@/data/faculties/ingenieria/isis/courses-isis-2025.json'
    )
  })

  it('returns null when the view is unknown', () => {
    expect(resolveDatasetPath('ingenieria', 'isis', 'no-existe')).toBeNull()
  })
})

describe('loadCoursesDatasetDynamic', () => {
  it('loads a real courses dataset from disk', () => {
    const dataset = loadCoursesDatasetDynamic('ingenieria', 'isis', 'courses-isis-2025.json')
    expect(dataset).not.toBeNull()
    expect(Array.isArray(dataset?.courses)).toBe(true)
    expect(dataset!.courses.length).toBeGreaterThan(0)
  })

  it('returns null instead of throwing when the file does not exist', () => {
    // Este caso ejercita a propósito la rama de "archivo no encontrado", que internamente
    // hace console.warn antes de devolver null. Se silencia aquí para no confundirlo con un
    // fallo real; el warning en código de producción sigue intacto para casos reales.
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(loadCoursesDatasetDynamic('ingenieria', 'isis', 'no-existe.json')).toBeNull()
    expect(warnSpy).toHaveBeenCalledOnce()

    warnSpy.mockRestore()
  })
})

describe('resolveElectivesFiles', () => {
  it('returns the declared elective files for a career that has them', () => {
    expect(resolveElectivesFiles('ingenieria', 'isis')).toEqual({
      science: 'electives-science-isis.json',
      engineering: 'electives-engineering-isis.json',
    })
  })

  it('returns null for a career without declared electives', () => {
    expect(resolveElectivesFiles('ingenieria', 'iqui')).toBeNull()
  })
})

describe('loadAllCoursesFromCatalog', () => {
  it('loads every registered coursemap dataset keyed by faculty/career/file', () => {
    const all = loadAllCoursesFromCatalog()

    expect(all['ingenieria/isis/courses-isis-2025.json']).toBeDefined()
    expect(all['ingenieria/iqui/iqui_2021.json']).toBeDefined()
    // La vista de homologaciones de ISIS no es coursemap: no debe aparecer en el mapa.
    expect(all['ingenieria/isis/homologations-isis.json']).toBeUndefined()
  })
})

describe('resolveHomologationRules / getThreeHundredSeriesPattern', () => {
  it('resolves declared homologation rules for a known ruleset', () => {
    const rules = resolveHomologationRules('isis-old')
    expect(rules?.threeHundredSeriesPattern).toBe('ISIS-3')
    expect(rules?.careerPrefix).toBe('ISIS')

    expect(getThreeHundredSeriesPattern('isis-old')).toBe('ISIS-3')
  })

  it('returns null/undefined-safe defaults for an unregistered or missing ruleset', () => {
    expect(resolveHomologationRules('ruleset-que-no-existe')).toBeNull()
    expect(resolveHomologationRules(undefined)).toBeNull()
    expect(getThreeHundredSeriesPattern(undefined)).toBeNull()
  })
})
