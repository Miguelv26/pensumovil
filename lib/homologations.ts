import homologationsData from '@/data/homologations.json'

export type Homologations = {
  newToOld: Record<string, string[]>
  oldToNew: Record<string, string[]>
  oldCourseNames?: Record<string, string>
  newCourseNames?: Record<string, string>
}

const data: Homologations = homologationsData as any

export function getOldEquivalents(newCode: string): string[] {
  return data.newToOld[newCode] ?? []
}

export function getNewEquivalents(oldCode: string): string[] {
  return data.oldToNew[oldCode] ?? []
}

// Minimal examples (can be promoted to tests)
export function _examples() {
  return {
    ISIS_1611_to_old: getOldEquivalents('ISIS-1611'),
    ISIS_2611_to_old: getOldEquivalents('ISIS-2611'),
    old_3302_to_new: getNewEquivalents('ISIS-3302'),
    old_3xxx_to_new: getNewEquivalents('ISIS-3XXX'),
  }
}
