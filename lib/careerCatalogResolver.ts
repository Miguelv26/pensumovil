/**
 * CareerCatalogResolver: vista unificada de definiciones de carrera desde el catalogo.
 *
 * Centraliza toda la metadata de facultades, carreras y vistas en una sola
 * fuente de verdad (data/faculties/index.json). Reemplaza hardcode disperso
 * por busquedas declarativas de configuracion.
 *
 * Uso:
 *   const view = resolveCatalogView('ingenieria', 'isis', 'nuevo')
 *   console.log(view.ruleset) // 'isis-2025'
 *   console.log(view.counterpartViewId) // 'antiguo'
 */

import catalogData from '@/data/faculties/index.json'
import { validateCatalogDataStrict } from '@/lib/datasetValidation'
import type { CoursesDataset } from '@/lib/types'

let isCatalogValidated = false

function ensureCatalogValidated(): void {
  if (isCatalogValidated) return
  validateCatalogDataStrict(catalogData, 'data/faculties/index.json')
  isCatalogValidated = true
}

/**
 * Forma cruda de una vista tal como aparece en data/faculties/index.json.
 * Los campos opcionales no estan presentes en todas las vistas del JSON (por eso el
 * import tipado de resolveJsonModule infiere un tipo mas angosto que este); este tipo
 * describe el esquema completo que soporta el catalogo, y se usa como unico punto de
 * "as" del archivo en vez de castear (view as any) en cada funcion.
 */
interface RawCatalogView {
  id: string
  label?: string
  kind?: 'coursemap' | 'homologations'
  file?: string
  ruleset?: string
  helpPanelId?: string | null
  counterpartViewId?: string
  homologationsViewId?: string
  isReferenceCurriculum?: boolean
  referenceCurriculumViewId?: string
}

interface RawCatalogCareer {
  id: string
  name?: string
  views: RawCatalogView[]
  electivesFiles?: { science: string; engineering: string }
}

interface RawCatalogFaculty {
  id: string
  careers: RawCatalogCareer[]
}

interface RawHomologationRules {
  threeHundredSeriesPattern?: string | null
  homologationRules?: Record<string, unknown>
  careerPrefix?: string | null
}

interface RawCatalogData {
  faculties: RawCatalogFaculty[]
  rulesets?: Record<string, RawHomologationRules>
}

// Unico punto de cast del archivo: el JSON tiene forma heterogenea entre vistas
// (no todas declaran los mismos campos opcionales), asi que el tipo inferido por
// resolveJsonModule es mas angosto que el esquema real que soporta el catalogo.
const catalog = catalogData as unknown as RawCatalogData

function findCatalogCareer(faculty: string, career: string): RawCatalogCareer | null {
  const catalogFaculty = catalog.faculties.find(f => f.id === faculty)
  if (!catalogFaculty) return null

  return catalogFaculty.careers.find(c => c.id === career) ?? null
}

/**
 * Type guard runtime para un dataset de cursos cargado dinamicamente via require().
 * Valida solo la forma minima esperada (courses: array); la validacion de contenido de
 * cada curso ya la hace lib/datasetValidation.ts en otro punto del pipeline.
 */
function isCoursesDataset(value: unknown): value is CoursesDataset {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { courses?: unknown }).courses)
  )
}

/**
 * Normaliza una vista cruda del catalogo a ViewDefinition, aplicando los defaults
 * compartidos (kind, helpPanelId, etc). Unica fuente de esta logica de normalizacion
 * — antes estaba duplicada en resolveCatalogView, resolveCatalogViewByFile y
 * resolveCareersCareer.
 */
function normalizeViewDefinition(view: RawCatalogView): ViewDefinition {
  return {
    viewId: view.id,
    label: view.label || view.id,
    kind: view.kind || 'coursemap',
    file: view.file || '',
    ruleset: view.ruleset || undefined,
    helpPanelId: view.helpPanelId ?? null,
    counterpartViewId: view.counterpartViewId || undefined,
    homologationsViewId: view.homologationsViewId || undefined,
    isReferenceCurriculum: view.isReferenceCurriculum || false,
    referenceCurriculumViewId: view.referenceCurriculumViewId || undefined,
  }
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
 * Resuelve una vista individual desde el catalogo.
 * Devuelve la metadata completa de esa vista: ruleset, helpPanelId, counterpart, etc.
 *
 * Devuelve null si no existe la vista (permite fallback controlado en los callers).
 */
export function resolveCatalogView(
  faculty: string,
  career: string,
  viewId: string
): ViewDefinition | null {
  ensureCatalogValidated()

  const catalogCareer = findCatalogCareer(faculty, career)
  if (!catalogCareer) return null

  const view = catalogCareer.views.find(v => v.id === viewId)
  if (!view) return null

  return normalizeViewDefinition(view)
}

/**
 * Resuelve una vista individual desde el catalogo usando su nombre de archivo dataset.
 * Util cuando el caller ya tiene el valor de file y necesita metadata del catalogo.
 */
export function resolveCatalogViewByFile(
  faculty: string,
  career: string,
  filename: string
): ViewDefinition | null {
  ensureCatalogValidated()

  const catalogCareer = findCatalogCareer(faculty, career)
  if (!catalogCareer) return null

  const view = catalogCareer.views.find(v => v.file === filename)
  if (!view) return null

  return normalizeViewDefinition(view)
}

/**
 * Resuelve la definicion completa de una carrera.
 * Util para listar todas las vistas disponibles de la carrera.
 */
export function resolveCareersCareer(
  faculty: string,
  career: string
): CareerDefinition | null {
  ensureCatalogValidated()

  const catalogCareer = findCatalogCareer(faculty, career)
  if (!catalogCareer) return null

  return {
    facultyId: faculty,
    careerId: career,
    name: catalogCareer.name || career,
    views: catalogCareer.views.map(normalizeViewDefinition),
  }
}

/**
 * Deriva el ruleset desde la metadata de la vista en catalogo.
 *
 * Esto reemplaza la logica anterior basada en pattern matching:
 * - En vez de: if (viewId === 'nuevo') return 'isis-2025'
 * - Se usa: viewDef.ruleset desde catalogo
 *
 * Devuelve undefined cuando falta ruleset.
 * Los callers que requieran modo estricto deben validar de forma explicita.
 */
export function deriveRulesetFromView(view: ViewDefinition | null): string | undefined {
  if (!view || !view.ruleset) return undefined
  return view.ruleset
}

/**
 * Resuelve ruleset para una vista del catalogo con validacion estricta.
 *
 * - En vistas coursemap, ruleset debe estar presente en esa vista.
 * - En vistas homologations, ruleset se infiere desde la vista coursemap de referencia/principal.
 *
 * Lanza error cuando la metadata del catalogo es incompleta, en lugar de asumir defaults silenciosos.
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
 * Resuelve la vista contraparte para una vista dada.
 * Ejemplo: para "nuevo", devuelve "antiguo" (si esta definida en catalogo).
 *
 * Esto reemplaza:
 * - if (viewId === 'nuevo') return 'antiguo'
 * - if (viewId === 'antiguo') return 'nuevo'
 *
 * Ahora se lee de forma declarativa desde catalog.counterpartViewId.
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
 * Resuelve la vista de homologaciones si existe.
 * Ejemplo: para ISIS, devuelve la vista "homologaciones" si esta definida.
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
 * Resuelve la vista curricular de referencia (la version "nueva"/"reformada").
 * Se usa al comparar pensum antiguo vs nuevo.
 *
 * Ejemplo: para "antiguo", devuelve la vista "nuevo" para comparacion.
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
 * Determina si una vista es el curriculo de "referencia" (nuevo/reformado).
 * Funcion utilitaria para verificar tipo de vista sin comparar strings.
 */
export function isReferenceCurriculumView(view: ViewDefinition | null): boolean {
  return view?.isReferenceCurriculum === true
}

/**
 * PASO 5A: Resuelve ruta de archivo dataset desde metadata del catalogo.
 *
 * Esto permite carga dinamica de datasets SIN hardcodear imports en dataRegistry.ts.
 *
 * Uso:
 *   const filename = view.file  // 'courses-isis-2025.json'
 *   const path = resolveDatasetPath('ingenieria', 'isis', 'nuevo')
 *   // Devuelve: '@/data/ingenieria/isis/courses-isis-2025.json'
 *
 * Esta ruta puede usarse con require() o import() dinamico para cargar datasets
 * de cualquier carrera sin prerregistro manual en dataRegistry.
 */
export function resolveDatasetPath(
  faculty: string,
  career: string,
  viewId: string
): string | null {
  const view = resolveCatalogView(faculty, career, viewId)
  if (!view || !view.file) return null
  
  // Construye ruta relativa al directorio data/
  return `@/data/faculties/${faculty}/${career}/${view.file}`
}

/**
 * PASO 5A: Carga dataset de cursos dinamicamente usando require.
 *
 * Reemplaza el enfoque anterior de imports hardcodeados en dataRegistry.ts.
 * Permite cargar datasets de cualquier carrera sin cambios de codigo.
 *
 * Esta funcion:
 * 1. Lee la ruta del archivo desde metadata del catalogo
 * 2. Usa require() para cargarla dinamicamente en build time
 * 3. Valida los datos cargados
 * 4. Devuelve el dataset
 *
 * Fallback: devuelve null si no encuentra el archivo (lo maneja el caller)
 */
export function loadCoursesDatasetDynamic(
  faculty: string,
  career: string,
  filename: string
): CoursesDataset | null {
  try {
    // Construye ruta: data/faculties/faculty/career/filename.json
    const modulePath = `../data/faculties/${faculty}/${career}/${filename}`
    
    // Usa require para cargar en build time
    // Next.js maneja correctamente este flujo durante el build
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const dataset: unknown = require(modulePath)
    
    return isCoursesDataset(dataset) ? dataset : null
  } catch (error) {
    console.warn(
      `Failed to load courses dataset: ${faculty}/${career}/${filename}`,
      error
    )
    return null
  }
}

/**
 * PASO 5A: Carga dataset de homologaciones dinamicamente usando require.
 *
 * Mismo patron de loadCoursesDatasetDynamic, aplicado a homologaciones.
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
 * Carga dataset de electivas dinamicamente usando require.
 * Mismo patron que loadCoursesDatasetDynamic.
 */
export function loadElectivesDatasetDynamic(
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
    console.warn(`Failed to load electives dataset: ${faculty}/${career}/${filename}`, error)
    return null
  }
}

/**
 * Devuelve los nombres de archivos de electivas declarados en index.json para una carrera.
 * Devuelve null si la carrera no tiene electivas declaradas.
 */
export function resolveElectivesFiles(
  faculty: string,
  career: string
): { science: string; engineering: string } | null {
  ensureCatalogValidated()
  return findCatalogCareer(faculty, career)?.electivesFiles ?? null
}

/**
 * Devuelve todos los datasets de courses conocidos por el catalogo usando carga dinamica.
 * Reemplaza Object.keys(coursesFiles) en tests y otros iteradores del registro estatico.
 * key = "faculty/career/filename"
 */
export function loadAllCoursesFromCatalog(): Record<string, CoursesDataset> {
  ensureCatalogValidated()
  const result: Record<string, CoursesDataset> = {}
  for (const faculty of catalog.faculties) {
    for (const career of faculty.careers) {
      for (const view of career.views) {
        if (view.kind !== 'coursemap' || !view.file) continue
        const key = `${faculty.id}/${career.id}/${view.file}`
        const data = loadCoursesDatasetDynamic(faculty.id, career.id, view.file)
        if (data) result[key] = data
      }
    }
  }
  return result
}

/**
 * PASO 5B: Resuelve reglas de homologacion para un ruleset dado.
 *
 * Reemplaza validaciones hardcodeadas de patron ISIS-3XXX por reglas declarativas del catalogo.
 *
 * Uso:
 *   const rules = resolveHomologationRules('isis-2025')
 *   // Devuelve: { threeHundredSeriesPattern: 'ISIS-3', homologationRules: {...} }
 *
 * Esto habilita:
 * - Reglas distintas por ruleset/carrera (ISIS vs Economia vs Industrial)
 * - Declarar reglas en JSON, no en TypeScript
 * - Fallback seguro si las reglas no estan definidas
 */
export function resolveHomologationRules(rulesetId: string | undefined) {
  ensureCatalogValidated()

  if (!rulesetId) return null

  const rules = catalog.rulesets?.[rulesetId]

  if (!rules) return null

  return {
    threeHundredSeriesPattern: rules.threeHundredSeriesPattern || null,
    homologationRules: rules.homologationRules || {},
    careerPrefix: rules.careerPrefix || null,
  }
}

/**
 * PASO 5B: Obtiene el patron de "serie trescientos" para un ruleset.
 *
 * Ejemplo:
 * - isis-2025: "ISIS-3"
 * - economia-2024: "ECO-3" (hipotetico)
 *
 * Se usa en lugar de hardcodear: if (oldCourseCode.startsWith('ISIS-3'))
 */
export function getThreeHundredSeriesPattern(rulesetId: string | undefined): string | null {
  if (!rulesetId) return null
  
  const rules = resolveHomologationRules(rulesetId)
  return rules?.threeHundredSeriesPattern || null
}