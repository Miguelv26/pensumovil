import type { Course } from '@/lib/types'
import type { Homologations } from '@/lib/homologations'

export function mergeHomologationMappings(
  primary: Map<string, string>,
  secondary: Map<string, string>
): Map<string, string> {
  const merged = new Map(primary)
  secondary.forEach((value, key) => {
    if (!merged.has(key)) {
      merged.set(key, value)
    }
  })
  return merged
}

export function buildInverseHomologationMap(
  homologations: Map<string, string>,
  isOldCurriculum: boolean
): Map<string, string> {
  if (!isOldCurriculum) return new Map()

  const inverse = new Map<string, string>()
  // homologations: Map<newCode, oldCode>
  // inverse: Map<oldCode, newCode>
  homologations.forEach((oldCode, newCode) => {
    inverse.set(oldCode, newCode)
  })
  return inverse
}

export function collectHomologableCourses(params: {
  isOldCurriculum: boolean
  homologationsData: Homologations
  referenceNewCurriculumCourses: Course[]
  completedCourses: Set<string>
}): Course[] {
  const {
    isOldCurriculum,
    homologationsData,
    referenceNewCurriculumCourses,
    completedCourses,
  } = params

  if (!isOldCurriculum) return []

  const homologableList: Course[] = []

  if (homologationsData && homologationsData.newToOld) {
    Object.keys(homologationsData.newToOld).forEach(newCourseCode => {
      const newCourse = referenceNewCurriculumCourses.find(c => c.code === newCourseCode)
      if (newCourse && !completedCourses.has(newCourseCode)) {
        homologableList.push(newCourse)
      }
    })
  }

  return homologableList
}

export function findCourseCodeLinkedByOldCode(
  homologations: Map<string, string>,
  oldCode: string
): string | undefined {
  // Preserva el comportamiento actual: busca por value y retorna key.
  return Array.from(homologations.entries()).find(([, mappedOldCode]) => mappedOldCode === oldCode)?.[0]
}
