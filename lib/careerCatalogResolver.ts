/**
 * CareerCatalogResolver: Unified view of career definitions from catalog
 * 
 * Centralizes all metadata about faculties, careers, and views in a single
 * source of truth (data/faculties/index.json). Replaces scattered hardcoding
 * with declarative configuration lookups.
 * 
 * Usage:
 *   const view = resolveCatalogView('ingenieria', 'isis', 'nuevo')
 *   console.log(view.ruleset) // 'isis-2025'
 *   console.log(view.counterpartViewId) // 'antiguo'
 */

import catalogData from '@/data/faculties/index.json'
import { validateCatalogDataStrict } from '@/lib/datasetValidation'

let isCatalogValidated = false

function ensureCatalogValidated(): void {
  if (isCatalogValidated) return
  validateCatalogDataStrict(catalogData, 'data/faculties/index.json')
  isCatalogValidated = true
}

export interface ViewDefinition {
  viewId: string
  label: string
  kind: 'coursemap' | 'homologations'
  file: string
  ruleset?: string
  helpPanelId?: string | null
  counterpartViewId?: string
  homologationsViewId?: string
  isReferenceCurriculum?: boolean
  referenceCurriculumViewId?: string
}

export interface CareerDefinition {
  facultyId: string
  careerId: string
  name: string
  views: ViewDefinition[]
}

/**
 * Resolve a single view from the catalog.
 * Returns the full metadata for that view: ruleset, helpPanelId, counterpart, etc.
 * 
 * Returns null if view not found (allows graceful fallback in callers).
 */
export function resolveCatalogView(
  faculty: string,
  career: string,
  viewId: string
): ViewDefinition | null {
  ensureCatalogValidated()

  const catalogFaculty = catalogData.faculties.find(f => f.id === faculty)
  if (!catalogFaculty) return null

  const catalogCareer = catalogFaculty.careers.find(c => c.id === career)
  if (!catalogCareer) return null

  const view = catalogCareer.views.find(v => v.id === viewId)
  if (!view) return null

  // Normalize to ViewDefinition (match expected shape)
  const kind = (view as any).kind as 'coursemap' | 'homologations'
  return {
    viewId: view.id,
    label: view.label || viewId,
    kind: kind || 'coursemap',
    file: view.file || '',
    ruleset: (view as any).ruleset || undefined,
    helpPanelId: (view as any).helpPanelId || null,
    counterpartViewId: (view as any).counterpartViewId || undefined,
    homologationsViewId: (view as any).homologationsViewId || undefined,
    isReferenceCurriculum: (view as any).isReferenceCurriculum || false,
    referenceCurriculumViewId: (view as any).referenceCurriculumViewId || undefined,
  }
}

/**
 * Resolve a single view from the catalog using its dataset filename.
 * Useful when callers already have the file value and need catalog metadata.
 */
export function resolveCatalogViewByFile(
  faculty: string,
  career: string,
  filename: string
): ViewDefinition | null {
  ensureCatalogValidated()

  const catalogFaculty = catalogData.faculties.find(f => f.id === faculty)
  if (!catalogFaculty) return null

  const catalogCareer = catalogFaculty.careers.find(c => c.id === career)
  if (!catalogCareer) return null

  const view = catalogCareer.views.find(v => v.file === filename)
  if (!view) return null

  const kind = (view as any).kind as 'coursemap' | 'homologations'
  return {
    viewId: view.id,
    label: view.label || view.id,
    kind: kind || 'coursemap',
    file: view.file || '',
    ruleset: (view as any).ruleset || undefined,
    helpPanelId: (view as any).helpPanelId || null,
    counterpartViewId: (view as any).counterpartViewId || undefined,
    homologationsViewId: (view as any).homologationsViewId || undefined,
    isReferenceCurriculum: (view as any).isReferenceCurriculum || false,
    referenceCurriculumViewId: (view as any).referenceCurriculumViewId || undefined,
  }
}

/**
 * Resolve the entire career definition.
 * Useful for listing all available views for a career.
 */
export function resolveCareersCareer(
  faculty: string,
  career: string
): CareerDefinition | null {
  ensureCatalogValidated()

  const catalogFaculty = catalogData.faculties.find(f => f.id === faculty)
  if (!catalogFaculty) return null

  const catalogCareer = catalogFaculty.careers.find(c => c.id === career)
  if (!catalogCareer) return null

  return {
    facultyId: faculty,
    careerId: career,
    name: catalogCareer.name || career,
    views: catalogCareer.views.map(v => {
      const kind = (v as any).kind as 'coursemap' | 'homologations'
      return {
        viewId: v.id,
        label: v.label || v.id,
        kind: kind || 'coursemap',
        file: v.file || '',
        ruleset: (v as any).ruleset || undefined,
        helpPanelId: (v as any).helpPanelId || null,
        counterpartViewId: (v as any).counterpartViewId || undefined,
        homologationsViewId: (v as any).homologationsViewId || undefined,
        isReferenceCurriculum: (v as any).isReferenceCurriculum || false,
        referenceCurriculumViewId: (v as any).referenceCurriculumViewId || undefined,
      }
    }),
  }
}

/**
 * Derive ruleset from view catalog metadata.
 * 
 * This replaces the old pattern-matching logic:
 * - Instead of: if (viewId === 'nuevo') return 'isis-2025'
 * - We do: viewDef.ruleset from catalog
 * 
 * Returns undefined when ruleset is missing.
 * Callers that need strict behavior should validate explicitly.
 */
export function deriveRulesetFromView(view: ViewDefinition | null): string | undefined {
  if (!view || !view.ruleset) return undefined
  return view.ruleset
}

/**
 * Resolve ruleset for a catalog view with strict validation.
 *
 * - For coursemap views, ruleset must be present in that view.
 * - For homologations views, ruleset is inferred from the reference/primary coursemap view.
 *
 * Throws when catalog metadata is incomplete, instead of silently defaulting.
 */
export function resolveCatalogRuleset(
  faculty: string,
  career: string,
  viewId: string
): string {
  const view = resolveCatalogView(faculty, career, viewId)
  if (!view) {
    throw new Error(`Catalog view not found: ${faculty}/${career}/${viewId}`)
  }

  const directRuleset = deriveRulesetFromView(view)
  if (directRuleset) return directRuleset

  if (view.kind === 'homologations') {
    const careerDef = resolveCareersCareer(faculty, career)
    const coursemapViews = (careerDef?.views ?? []).filter(v => v.kind === 'coursemap')

    const explicitReferenceViewId = view.referenceCurriculumViewId
    const explicitReferenceView = explicitReferenceViewId
      ? coursemapViews.find(v => v.viewId === explicitReferenceViewId)
      : undefined
    if (explicitReferenceViewId && !explicitReferenceView) {
      throw new Error(
        `Invalid referenceCurriculumViewId "${explicitReferenceViewId}" for homologations view ${faculty}/${career}/${viewId}.`
      )
    }

    const linkedReferenceView = coursemapViews.find(
      v => v.homologationsViewId === viewId && v.isReferenceCurriculum === true
    )
    const referenceView = explicitReferenceView ?? linkedReferenceView
    if (!referenceView) {
      throw new Error(
        `Missing homologations reference metadata for ${faculty}/${career}/${viewId}. ` +
          `Set "referenceCurriculumViewId" on the homologations view, ` +
          `or mark one linked coursemap with "isReferenceCurriculum: true".`
      )
    }

    const inferredRuleset = deriveRulesetFromView(referenceView)
    if (inferredRuleset) return inferredRuleset

    throw new Error(
      `Missing ruleset in reference coursemap "${referenceView.viewId}" for homologations view ${faculty}/${career}/${viewId}.`
    )
  }

  throw new Error(
    `Missing required catalog ruleset metadata for ${faculty}/${career}/${viewId}. ` +
      `Add "ruleset" to the view (or define a reference coursemap view with ruleset).`
  )
}

/**
 * Resolve counterpart view for a given view.
 * Example: for "nuevo", returns "antiguo" (if defined in catalog).
 * 
 * This replaces:
 * - if (viewId === 'nuevo') return 'antiguo'
 * - if (viewId === 'antiguo') return 'nuevo'
 * 
 * Now reads declaratively from catalog.counterpartViewId.
 */
export function resolveCounterpartView(
  faculty: string,
  career: string,
  viewId: string
): string | undefined {
  const view = resolveCatalogView(faculty, career, viewId)
  return view?.counterpartViewId
}

/**
 * Resolve homologations view if it exists.
 * Example: for ISIS, returns "homologaciones" view if defined.
 */
export function resolveHomologationsView(
  faculty: string,
  career: string,
  viewId: string
): ViewDefinition | null {
  const view = resolveCatalogView(faculty, career, viewId)
  if (!view || !view.homologationsViewId) return null
  
  return resolveCatalogView(faculty, career, view.homologationsViewId)
}

/**
 * Resolve reference curriculum view (the "new"/"reformed" version).
 * Used when comparing old vs new curriculum.
 * 
 * Example: for "antiguo", returns the "nuevo" view for comparison.
 */
export function resolveReferenceCurriculumView(
  faculty: string,
  career: string,
  viewId: string
): ViewDefinition | null {
  const view = resolveCatalogView(faculty, career, viewId)
  if (!view || !view.referenceCurriculumViewId) return null
  
  return resolveCatalogView(faculty, career, view.referenceCurriculumViewId)
}

/**
 * Determine if a view is the "reference" (new/reformed) curriculum.
 * Utility function for checking view type without string comparison.
 */
export function isReferenceCurriculumView(view: ViewDefinition | null): boolean {
  return view?.isReferenceCurriculum === true
}

/**
 * PASO 5A: Resolve dataset file path from catalog metadata.
 * 
 * This enables dynamic loading of datasets WITHOUT hardcoding imports in dataRegistry.ts.
 * 
 * Usage:
 *   const filename = view.file  // 'courses-isis-2025.json'
 *   const path = resolveDatasetPath('ingenieria', 'isis', 'nuevo')
 *   // Returns: '@/data/ingenieria/isis/courses-isis-2025.json'
 * 
 * This path can be used with require() or dynamic import() to load ANY career's dataset
 * without pre-registering in dataRegistry.
 */
export function resolveDatasetPath(
  faculty: string,
  career: string,
  viewId: string
): string | null {
  const view = resolveCatalogView(faculty, career, viewId)
  if (!view || !view.file) return null
  
  // Build path relative to data/ directory
  return `@/data/faculties/${faculty}/${career}/${view.file}`
}

/**
 * PASO 5A: Load courses dataset dynamically using require.
 * 
 * Replaces the old approach of hardcoding imports in dataRegistry.ts.
 * Allows ANY career's dataset to be loaded without code changes.
 * 
 * This function:
 * 1. Reads the file path from catalog metadata
 * 2. Uses require() to load it dynamically at build time
 * 3. Validates the loaded data
 * 4. Returns the dataset
 * 
 * Fallback: Returns null if file not found (caller handles)
 */
export function loadCoursesDatasetDynamic(
  faculty: string,
  career: string,
  filename: string
) {
  try {
    // Construct path: data/faculties/faculty/career/filename.json
    const modulePath = `../data/faculties/${faculty}/${career}/${filename}`
    
    // Use require to load at build time
    // Next.js handles this correctly during build
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const dataset = require(modulePath)
    
    return dataset && typeof dataset === 'object' ? dataset : null
  } catch (error) {
    console.warn(
      `Failed to load courses dataset: ${faculty}/${career}/${filename}`,
      error
    )
    return null
  }
}

/**
 * PASO 5A: Load homologations dataset dynamically using require.
 * 
 * Same pattern as loadCoursesDatasetDynamic but for homologations.
 */
export function loadHomologationsDatasetDynamic(
  faculty: string,
  career: string,
  filename: string
) {
  try {
    const modulePath = `../data/faculties/${faculty}/${career}/${filename}`
    
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const dataset = require(modulePath)
    
    return dataset && typeof dataset === 'object' ? dataset : null
  } catch (error) {
    console.warn(
      `Failed to load homologations dataset: ${faculty}/${career}/${filename}`,
      error
    )
    return null
  }
}

/**
 * PASO 5B: Resolve homologation rules for a given ruleset.
 * 
 * Replaces hardcoded ISIS-3XXX pattern checks with declarative rules from catalog.
 * 
 * Usage:
 *   const rules = resolveHomologationRules('isis-2025')
 *   // Returns: { threeHundredSeriesPattern: 'ISIS-3', homologationRules: {...} }
 * 
 * This enables:
 * - Different rules per ruleset/career (ISIS vs Economía vs Industrial)
 * - Declaring rules in JSON, not in TypeScript
 * - Safe fallback if rules not defined
 */
export function resolveHomologationRules(rulesetId: string | undefined) {
  ensureCatalogValidated()

  if (!rulesetId) return null
  
  const rules = (catalogData as any).rulesets?.[rulesetId]
  
  if (!rules) return null
  
  return {
    threeHundredSeriesPattern: rules.threeHundredSeriesPattern || null,
    homologationRules: rules.homologationRules || {},
    careerPrefix: rules.careerPrefix || null,
  }
}

/**
 * PASO 5B: Get the "three hundred series" pattern for a ruleset.
 * 
 * Example:
 * - isis-2025: "ISIS-3"
 * - economia-2024: "ECO-3" (hypothetical)
 * 
 * Used instead of hardcoding: if (oldCourseCode.startsWith('ISIS-3'))
 */
export function getThreeHundredSeriesPattern(rulesetId: string | undefined): string | null {
  if (!rulesetId) return null
  
  const rules = resolveHomologationRules(rulesetId)
  return rules?.threeHundredSeriesPattern || null
}
