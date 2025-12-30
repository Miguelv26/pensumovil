import { CurriculumVersion } from './curriculum'

function getStorageKey(version: CurriculumVersion): string {
  return `prereq-radar-completed-courses-${version}`
}

function getOptionalChoicesKey(version: CurriculumVersion): string {
  return `prereq-radar-optional-choices-${version}`
}

export type OptionalCourseChoice = {
  courseCode: string
  countAs: 'regular' | 'electiva-prof' | 'cle' // 'regular' means it counts as its original type
  replacesCourse?: string // Course code this replaces (e.g., 'CLE-1' or 'ELEC-PROF-2')
}

export function getCompletedCourses(version: CurriculumVersion): Set<string> {
  if (typeof window === 'undefined') return new Set()
  
  try {
    const stored = localStorage.getItem(getStorageKey(version))
    if (!stored) return new Set()
    const codes = JSON.parse(stored) as string[]
    return new Set(codes)
  } catch {
    return new Set()
  }
}

export function saveCompletedCourses(completed: Set<string>, version: CurriculumVersion): void {
  if (typeof window === 'undefined') return
  
  try {
    const codes = Array.from(completed)
    localStorage.setItem(getStorageKey(version), JSON.stringify(codes))
  } catch {
    // Ignore storage errors
  }
}

export function getOptionalChoices(version: CurriculumVersion): Map<string, OptionalCourseChoice> {
  if (typeof window === 'undefined') return new Map()
  
  try {
    const stored = localStorage.getItem(getOptionalChoicesKey(version))
    if (!stored) return new Map()
    const choices = JSON.parse(stored) as OptionalCourseChoice[]
    return new Map(choices.map(c => [c.courseCode, c]))
  } catch {
    return new Map()
  }
}

export function saveOptionalChoices(choices: Map<string, OptionalCourseChoice>, version: CurriculumVersion): void {
  if (typeof window === 'undefined') return
  
  try {
    const choicesArray = Array.from(choices.values())
    localStorage.setItem(getOptionalChoicesKey(version), JSON.stringify(choicesArray))
  } catch {
    // Ignore storage errors
  }
}

export function toggleCourseCompletion(code: string, version: CurriculumVersion): Set<string> {
  const completed = getCompletedCourses(version)
  if (completed.has(code)) {
    completed.delete(code)
    // Also remove from optional choices if it exists
    const choices = getOptionalChoices(version)
    if (choices.has(code)) {
      choices.delete(code)
      saveOptionalChoices(choices, version)
    }
  } else {
    completed.add(code)
  }
  saveCompletedCourses(completed, version)
  return completed
}

