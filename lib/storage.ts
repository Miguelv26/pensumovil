function getStorageKey(storageKey: string): string {
  return `prereq-radar-completed-courses-${storageKey}`
}

function getOptionalChoicesKey(storageKey: string): string {
  return `prereq-radar-optional-choices-${storageKey}`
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

function getHomologationsKey(storageKey: string): string {
  return `prereq-radar-homologations-${storageKey}`
}

export function getCompletedCourses(storageKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set()
  
  try {
    const stored = localStorage.getItem(getStorageKey(storageKey))
    if (!stored) return new Set()
    const codes = JSON.parse(stored) as string[]
    return new Set(codes)
  } catch {
    return new Set()
  }
}

export function saveCompletedCourses(completed: Set<string>, storageKey: string): void {
  if (typeof window === 'undefined') return
  
  try {
    const codes = Array.from(completed)
    localStorage.setItem(getStorageKey(storageKey), JSON.stringify(codes))
  } catch {
    // Ignore storage errors
  }
}

export function getOptionalChoices(storageKey: string): Map<string, OptionalCourseChoice> {
  if (typeof window === 'undefined') return new Map()
  
  try {
    const stored = localStorage.getItem(getOptionalChoicesKey(storageKey))
    if (!stored) return new Map()
    const choices = JSON.parse(stored) as OptionalCourseChoice[]
    return new Map(choices.map(c => [c.courseCode, c]))
  } catch {
    return new Map()
  }
}

export function saveOptionalChoices(choices: Map<string, OptionalCourseChoice>, storageKey: string): void {
  if (typeof window === 'undefined') return
  
  try {
    const choicesArray = Array.from(choices.values())
    localStorage.setItem(getOptionalChoicesKey(storageKey), JSON.stringify(choicesArray))
  } catch {
    // Ignore storage errors
  }
}

export function toggleCourseCompletion(code: string, storageKey: string): Set<string> {
  const completed = getCompletedCourses(storageKey)
  if (completed.has(code)) {
    completed.delete(code)
    // Also remove from optional choices if it exists
    const choices = getOptionalChoices(storageKey)
    if (choices.has(code)) {
      choices.delete(code)
      saveOptionalChoices(choices, storageKey)
    }
  } else {
    completed.add(code)
  }
  saveCompletedCourses(completed, storageKey)
  return completed
}

export function getHomologations(storageKey: string): Map<string, string> {
  if (typeof window === 'undefined') return new Map()
  
  try {
    const stored = localStorage.getItem(getHomologationsKey(storageKey))
    if (!stored) return new Map()
    const mappings = JSON.parse(stored) as HomologationMapping[]
    return new Map(mappings.map(m => [m.newCourseCode, m.oldCourseCode]))
  } catch {
    return new Map()
  }
}

export function saveHomologations(homologations: Map<string, string>, storageKey: string): void {
  if (typeof window === 'undefined') return
  
  try {
    const mappingsArray: HomologationMapping[] = Array.from(homologations.entries()).map(([newCode, oldCode]) => ({
      oldCourseCode: oldCode,
      newCourseCode: newCode,
    }))
    localStorage.setItem(getHomologationsKey(storageKey), JSON.stringify(mappingsArray))
  } catch {
    // Ignore storage errors
  }
}

export function addHomologation(newCourseCode: string, oldCourseCode: string, storageKey: string): void {
  const homologations = getHomologations(storageKey)
  homologations.set(newCourseCode, oldCourseCode)
  saveHomologations(homologations, storageKey)
}

export function removeHomologation(newCourseCode: string, storageKey: string): void {
  const homologations = getHomologations(storageKey)
  homologations.delete(newCourseCode)
  saveHomologations(homologations, storageKey)
}

