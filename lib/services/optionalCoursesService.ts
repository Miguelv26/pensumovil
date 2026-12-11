import type { Course, CurriculumConfig, OptionalCoursesIdentificationConfig } from '@/lib/types'
import { findUncountedAlternatives } from '@/lib/alternativeCourses'
import type { OptionalCourseChoice } from '@/lib/storage'
import { resolveOptionalCoursesIdentificationConfig } from '@/lib/curriculumConfig'

function resolveIdentificationConfig(curriculumConfig?: CurriculumConfig): OptionalCoursesIdentificationConfig {
  return resolveOptionalCoursesIdentificationConfig(curriculumConfig)
}

function hasAnyPrefix(code: string, prefixes: string[]): boolean {
  return prefixes.some(prefix => code.startsWith(prefix))
}

type OptionalCourseBucket = 'cle' | 'electiva-prof' | 'electiva-cien'

const OPTIONAL_BUCKET_ALIASES: Record<OptionalCourseBucket, string[]> = {
  'cle': ['cle', 'libre-eleccion', 'free-elective'],
  'electiva-prof': ['electiva-prof', 'electiva-profesional', 'professional-elective'],
  'electiva-cien': ['electiva-cien', 'electiva-cientifica', 'scientific-elective'],
}

function normalizeOptionalTag(value: string | undefined): string {
  return (value ?? '').trim().toLowerCase()
}

function normalizeOptionalTags(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) {
    return value.map(normalizeOptionalTag).filter(Boolean)
  }
  const normalized = normalizeOptionalTag(value)
  return normalized ? [normalized] : []
}

function resolveOptionalBucketByMetadata(course: Course): OptionalCourseBucket | null {
  const optionalType = normalizeOptionalTag(course.optionalType)
  const categoryValues = normalizeOptionalTags(course.category)
  const values = [optionalType, ...categoryValues].filter(Boolean)

  if (values.length === 0) return null

  const bucket = (Object.entries(OPTIONAL_BUCKET_ALIASES) as Array<[OptionalCourseBucket, string[]]>).find(
    ([, aliases]) => values.some(value => aliases.includes(value))
  )

  return bucket?.[0] ?? null
}

function matchesOptionalBucketByConfig(
  course: Course,
  bucket: OptionalCourseBucket,
  identification: OptionalCoursesIdentificationConfig
): boolean {
  if (bucket === 'cle') {
    return hasAnyPrefix(course.code, identification.cleCodePrefixes)
  }

  if (bucket === 'electiva-prof') {
    return hasAnyPrefix(course.code, identification.professionalElectiveCodePrefixes)
  }

  return hasAnyPrefix(course.code, identification.scientificElectiveCodePrefixes)
}

function matchesOptionalBucket(
  course: Course,
  bucket: OptionalCourseBucket,
  identification: OptionalCoursesIdentificationConfig
): boolean {
  const metadataBucket = resolveOptionalBucketByMetadata(course)
  if (metadataBucket) {
    return metadataBucket === bucket
  }

  return matchesOptionalBucketByConfig(course, bucket, identification)
}

export function isElectiveLikeCourse(course: Course, curriculumConfig?: CurriculumConfig): boolean {
  const identification = resolveIdentificationConfig(curriculumConfig)
  return (
    matchesOptionalBucket(course, 'electiva-prof', identification) ||
    matchesOptionalBucket(course, 'electiva-cien', identification)
  )
}

export function isProfessionalElectiveCourse(course: Course, curriculumConfig?: CurriculumConfig): boolean {
  const identification = resolveIdentificationConfig(curriculumConfig)
  return matchesOptionalBucket(course, 'electiva-prof', identification)
}

/** Casillas que llena una eleccion: la principal y, si llena varias a la vez, las demas. */
export function replacedCodesOf(choice?: OptionalCourseChoice): string[] {
  if (!choice?.replacesCourse) return []
  return [choice.replacesCourse, ...(choice.alsoReplaces ?? [])]
}

/**
 * Creditos con los que cuenta un curso que llena casillas de otro tipo:
 *   - como CLE, sus propios creditos (los CLE se cuentan por creditos: uno de 3 da 3);
 *   - como electiva profesional, lo menor entre sus creditos y los de las casillas que llena: uno
 *     de 3 que llena el par de electivas 2+2 cuenta 3 (3 de 4); uno que llena una sola de 2, 2.
 * Las demas casillas que llena junto con la principal (alsoReplaces) no suman aparte.
 */
export function replacementCredits(course: Course, choice: OptionalCourseChoice | undefined, courseMap: Map<string, Course>): number {
  const own = course.credits || 0
  const codes = replacedCodesOf(choice)
  if (codes.length === 0 || choice?.countAs !== 'electiva-prof') return own
  const slots = codes.reduce((sum, code) => sum + (courseMap.get(code)?.credits ?? 0), 0)
  return slots > 0 ? Math.min(own, slots) : own
}

export function buildReplacedByMap(optionalChoices: Map<string, OptionalCourseChoice>): Map<string, string> {
  const map = new Map<string, string>()
  Array.from(optionalChoices.values()).forEach(choice => {
    replacedCodesOf(choice).forEach(code => map.set(code, choice.courseCode))
  })
  return map
}

export function filterAvailableCLEs(courses: Course[], curriculumConfig?: CurriculumConfig): Course[] {
  const identification = resolveIdentificationConfig(curriculumConfig)
  return courses.filter(c => matchesOptionalBucket(c, 'cle', identification))
}

export function filterAvailableElectivas(courses: Course[], curriculumConfig?: CurriculumConfig): Course[] {
  const identification = resolveIdentificationConfig(curriculumConfig)
  return courses.filter(c => matchesOptionalBucket(c, 'electiva-prof', identification))
}

export function filterAvailableCientificas(courses: Course[], curriculumConfig?: CurriculumConfig): Course[] {
  const identification = resolveIdentificationConfig(curriculumConfig)
  return courses.filter(c => matchesOptionalBucket(c, 'electiva-cien', identification))
}

export function filterAdditionalCourses(courses: Course[]): Course[] {
  return courses.filter(c => c.optionalGroup === 'additional-courses')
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
  // "Una de las dos" (ISIS-3425 o ISIS-3710): la segunda aprobada sin eleccion no suma.
  const allCourses = Object.values(laidOutCoursesBySemester).flat()
  const uncountedAlternatives = findUncountedAlternatives(allCourses, completedCourses, optionalChoices)
  const courseByCode = new Map(allCourses.map(course => [course.code, course]))

  semesterOrder.forEach(semester => {
    const coursesInSemester = laidOutCoursesBySemester[semester] ?? []

    let total = 0
    coursesInSemester.forEach(course => {
      if (course.optionalGroup === 'additional-courses') return

      if (!completedCourses.has(course.code)) return

      if (uncountedAlternatives.has(course.code)) return

      const choice = optionalChoices.get(course.code)
      // Si cuenta como CLE o electiva, sus creditos se ven en la casilla que reemplaza.
      if (choice?.replacesCourse && completedCourses.has(choice.replacesCourse)) return
      const isHomologating = homologations.has(course.code)
      const isHomologated = inverseHomologations.has(course.code)
      const replacingCourse = replacedByMap.get(course.code)
      const isBeingReplaced = replacingCourse ? completedCourses.has(replacingCourse) : false

      if (isBeingReplaced && replacingCourse) {
        // La casilla principal muestra los creditos del curso que la llena; las demas que llena
        // con ella (el par de electivas, el grupo de CLE) no suman aparte.
        const replacingChoice = optionalChoices.get(replacingCourse)
        const replacing = courseByCode.get(replacingCourse)
        if (replacingChoice?.replacesCourse === course.code) {
          total += replacing ? replacementCredits(replacing, replacingChoice, courseByCode) : 3
        }
      } else if (isHomologating || isHomologated) {
        total += 3
      } else if (choice?.countAs === 'electiva-prof') {
        total += 2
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

/**
 * Cursos completados tal como cuentan en el avance: sin los que otro curso reemplaza, con los
 * creditos ajustados (homologacion: 3, electiva profesional: 2) y, si un curso optativo reemplaza
 * a otro (p. ej. un curso adicional que cuenta como CLE-1), con la etiqueta de educacion general
 * del curso reemplazado, porque ocupa su cupo.
 */
export function resolveCountedCompletedCourses({
  completedCourses,
  courseMap,
  optionalChoices,
  replacedByMap,
  homologations,
  inverseHomologations,
}: CompletedCreditsParams): Course[] {
  const counted: Course[] = []
  const uncountedAlternatives = findUncountedAlternatives(Array.from(courseMap.values()), completedCourses, optionalChoices)

  completedCourses.forEach(courseCode => {
    const course = courseMap.get(courseCode)
    if (!course) return

    if (replacedByMap.has(courseCode)) return
    if (uncountedAlternatives.has(courseCode)) return

    const choice = optionalChoices.get(courseCode)
    const isAdditional = course.optionalGroup === 'additional-courses'

    if (isAdditional && !choice?.replacesCourse) return

    let credits = course.credits || 0
    if (!isAdditional && (homologations.has(courseCode) || inverseHomologations.has(courseCode))) {
      credits = 3
    } else if (choice?.replacesCourse) {
      credits = replacementCredits(course, choice, courseMap)
    } else if (!isAdditional && choice?.countAs === 'electiva-prof') {
      credits = 2
    }

    let generalEducationTag = course.generalEducationTag
    if (choice?.replacesCourse) {
      const replaced = courseMap.get(choice.replacesCourse)
      generalEducationTag = replaced
        ? replaced.generalEducationTag
        : (choice.countAs === 'cle' ? 'cle' : undefined)
    }

    counted.push({ ...course, credits, generalEducationTag })
  })

  return counted
}

export function calculateCompletedCreditsByRules(params: CompletedCreditsParams): number {
  return resolveCountedCompletedCourses(params).reduce((total, course) => total + course.credits, 0)
}
