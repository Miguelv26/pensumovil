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

export type HomologationMapping = {
  oldCourseCode: string
  newCourseCode: string
}

function getHomologationsKey(version: CurriculumVersion): string {
  return `prereq-radar-homologations-${version}`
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

export function getHomologations(version: CurriculumVersion): Map<string, string> {
  if (typeof window === 'undefined') return new Map()
  
  try {
    const stored = localStorage.getItem(getHomologationsKey(version))
    if (!stored) return new Map()
    const mappings = JSON.parse(stored) as HomologationMapping[]
    return new Map(mappings.map(m => [m.oldCourseCode, m.newCourseCode]))
  } catch {
    return new Map()
  }
}

export function saveHomologations(homologations: Map<string, string>, version: CurriculumVersion): void {
  if (typeof window === 'undefined') return
  
  try {
    const mappingsArray: HomologationMapping[] = Array.from(homologations.entries()).map(([oldCode, newCode]) => ({
      oldCourseCode: oldCode,
      newCourseCode: newCode,
    }))
    localStorage.setItem(getHomologationsKey(version), JSON.stringify(mappingsArray))
  } catch {
    // Ignore storage errors
  }
}

export function addHomologation(oldCourseCode: string, newCourseCode: string, version: CurriculumVersion): void {
  const homologations = getHomologations(version)
  homologations.set(oldCourseCode, newCourseCode)
  saveHomologations(homologations, version)
}

export function removeHomologation(oldCourseCode: string, version: CurriculumVersion): void {
  const homologations = getHomologations(version)
  homologations.delete(oldCourseCode)
  saveHomologations(homologations, version)
}

