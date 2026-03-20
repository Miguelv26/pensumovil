import type { Course } from '@/lib/types'
import type { OptionalCourseChoice } from '@/lib/storage'

export function buildReplacedByMap(optionalChoices: Map<string, OptionalCourseChoice>): Map<string, string> {
  const map = new Map<string, string>()
  Array.from(optionalChoices.values()).forEach(choice => {
    if (choice.replacesCourse) {
      map.set(choice.replacesCourse, choice.courseCode)
    }
  })
  return map
}

export function filterAvailableCLEs(courses: Course[]): Course[] {
  return courses.filter(c => c.code.startsWith('CLE-'))
}

export function filterAvailableElectivas(courses: Course[]): Course[] {
  return courses.filter(c => c.code.startsWith('ELEC-PROF-') || c.code.startsWith('EP-'))
}

export function filterAvailableCientificas(courses: Course[]): Course[] {
  return courses.filter(c => c.code.startsWith('ELEC-CIEN-'))
}

export function filterAdditionalCourses(courses: Course[]): Course[] {
  return courses.filter(c => c.optionalGroup === 'additional-courses')
}

function pickWebEmpresarialPreferred(
  coursesInSemester: Course[],
  completedCourses: Set<string>
): Course | null {
  const webGroup = coursesInSemester.filter(c => c.optionalGroup === 'web-empresarial')
  if (webGroup.length === 0) return null
  return webGroup.find(c => completedCourses.has(c.code)) ?? webGroup[0]
}

type SemesterCreditsParams = {
  semesterOrder: number[]
  laidOutCoursesBySemester: Record<number, Course[]>
  completedCourses: Set<string>
  optionalChoices: Map<string, OptionalCourseChoice>
  homologations: Map<string, string>
  inverseHomologations: Map<string, string>
  replacedByMap: Map<string, string>
}

export function calculateSemesterCreditsByRules({
  semesterOrder,
  laidOutCoursesBySemester,
  completedCourses,
  optionalChoices,
  homologations,
  inverseHomologations,
  replacedByMap,
}: SemesterCreditsParams): Map<number, number> {
  const credits = new Map<number, number>()

  semesterOrder.forEach(semester => {
    const coursesInSemester = laidOutCoursesBySemester[semester] ?? []
    const webEmpresarialPreferred = pickWebEmpresarialPreferred(coursesInSemester, completedCourses)

    let total = 0
    coursesInSemester.forEach(course => {
      if (course.optionalGroup === 'additional-courses') return

      if (!completedCourses.has(course.code)) return

      if (
        course.optionalGroup === 'web-empresarial' &&
        webEmpresarialPreferred &&
        course.code !== webEmpresarialPreferred.code
      ) {
        return
      }

      const choice = optionalChoices.get(course.code)
      const isHomologating = homologations.has(course.code)
      const isHomologated = inverseHomologations.has(course.code)
      const replacingCourse = replacedByMap.get(course.code)
      const isBeingReplaced = replacingCourse ? completedCourses.has(replacingCourse) : false

      if (isHomologating || isHomologated || isBeingReplaced) {
        total += 3
      } else if (choice?.countAs === 'electiva-prof') {
        total += 3
      } else {
        total += course.credits ?? 0
      }
    })

    credits.set(semester, total)
  })

  return credits
}

type CompletedCreditsParams = {
  completedCourses: Set<string>
  courseMap: Map<string, Course>
  optionalChoices: Map<string, OptionalCourseChoice>
  replacedByMap: Map<string, string>
  homologations: Map<string, string>
  inverseHomologations: Map<string, string>
}

export function calculateCompletedCreditsByRules({
  completedCourses,
  courseMap,
  optionalChoices,
  replacedByMap,
  homologations,
  inverseHomologations,
}: CompletedCreditsParams): number {
  return Array.from(completedCourses).reduce((total, courseCode) => {
    const course = courseMap.get(courseCode)
    if (!course) return total

    if (replacedByMap.has(courseCode)) return total

    const choice = optionalChoices.get(courseCode)

    if (course.optionalGroup === 'additional-courses') {
      if (choice?.replacesCourse) {
        return total + (course.credits || 0)
      }
      return total
    }

    const isHomologating = homologations.has(courseCode)
    const isHomologated = inverseHomologations.has(courseCode)

    if (isHomologating || isHomologated) {
      return total + 3
    }

    if (choice?.countAs === 'electiva-prof') {
      return total + 3
    }

    return total + (course.credits || 0)
  }, 0)
}
