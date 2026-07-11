import { loadElectivesDatasetDynamic, resolveElectivesFiles } from '@/lib/careerCatalogResolver'

export type EngineeringElectiveCourseOption = {
  code: string
  name: string
}

export type EngineeringElectivesDataset = {
  semesters: Record<string, EngineeringElectiveCourseOption[]>
}

const DEFAULT_SEMESTER_BY_RULESET: Record<string, string> = {
  'isis-old': '2025-2',
  'isis-2025': '2025-2',
  'isis-2026-2': '2025-2',
}

export function getEngineeringElectivesDataset(
  faculty: string,
  career: string
): EngineeringElectivesDataset | null {
  const files = resolveElectivesFiles(faculty, career)
  if (!files?.engineering) return null
  return loadElectivesDatasetDynamic(faculty, career, files.engineering) as EngineeringElectivesDataset | null
}

export function resolveEngineeringElectivesSemester(
  ruleset?: string,
  dataset?: EngineeringElectivesDataset | null
): string | null {
  if (!dataset?.semesters) return null

  if (ruleset && DEFAULT_SEMESTER_BY_RULESET[ruleset] && dataset.semesters[DEFAULT_SEMESTER_BY_RULESET[ruleset]]) {
    return DEFAULT_SEMESTER_BY_RULESET[ruleset]
  }

  return Object.keys(dataset.semesters)[0] ?? null
}

export function getEngineeringElectiveOptionsBySemester(
  dataset: EngineeringElectivesDataset | null | undefined,
  semester: string | null
): EngineeringElectiveCourseOption[] {
  if (!dataset?.semesters || !semester) return []
  return dataset.semesters[semester] ?? []
}