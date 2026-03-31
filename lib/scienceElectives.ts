import { scienceElectivesFiles } from '@/lib/dataRegistry'

export type ScienceElectiveCourseOption = {
  code: string
  name: string
}

export type ScienceElectivesDataset = {
  semesters: Record<string, ScienceElectiveCourseOption[]>
}

const DEFAULT_SEMESTER_BY_RULESET: Record<string, string> = {
  'isis-old': '2025-2',
  'isis-2025': '2025-2',
  'isis-2026-2': '2025-2',
}

export function getScienceElectivesDataset(
  faculty: string,
  career: string,
  file = 'electives-science-isis.json'
): ScienceElectivesDataset | null {
  const key = `${faculty}/${career}/${file}`
  return (scienceElectivesFiles[key] as ScienceElectivesDataset | undefined) ?? null
}

export function resolveScienceElectivesSemester(
  ruleset?: string,
  dataset?: ScienceElectivesDataset | null
): string | null {
  if (!dataset?.semesters) return null

  if (ruleset && DEFAULT_SEMESTER_BY_RULESET[ruleset] && dataset.semesters[DEFAULT_SEMESTER_BY_RULESET[ruleset]]) {
    return DEFAULT_SEMESTER_BY_RULESET[ruleset]
  }

  return Object.keys(dataset.semesters)[0] ?? null
}

export function getScienceElectiveOptionsBySemester(
  dataset: ScienceElectivesDataset | null | undefined,
  semester: string | null
): ScienceElectiveCourseOption[] {
  if (!dataset?.semesters || !semester) return []
  return dataset.semesters[semester] ?? []
}
