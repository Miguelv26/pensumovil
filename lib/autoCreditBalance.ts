import type { Course } from '@/lib/types'

/**
 * Reacomodo automatico de la ubicacion por defecto cuando los ajustes automaticos del pensum
 * (transicion de CBU 2026-20, escenarios de infraestructura del DISC, cursos que se corren por
 * prerrequisitos) dejan un semestre por encima del tope normal de creditos. La idea: lo que el
 * mapa propone solo no debe pedir extracreditacion.
 *
 * Solo corrige lo que agregaron esos ajustes: el tope de cada semestre es el mayor entre el tope
 * normal y la carga que ya traia el pensum oficial, asi un pensum que de por si pasa el tope no
 * se toca. Mueve un curso a un semestre cercano con espacio sin romper prerrequisitos ni
 * correquisitos; si no hay a donde, deja el semestre como esta. Solo cambia `semester`.
 *
 * No depende de lo que el estudiante marca como aprobado: si dependiera, al marcar una materia
 * el reacomodo escogeria otra y la materia marcada saltaria de semestre.
 */

type BalanceOptions = {
  // Pensum oficial, antes de los ajustes automaticos.
  officialCourses: Course[]
  // Pensum con los ajustes automaticos ya aplicados.
  courses: Course[]
  // Tope sin extracreditacion del semestre (null: sin tope).
  normalCap: (semester: number) => number | null
  // Si el curso cuenta para el tope (los requisitos de idioma, por ejemplo, no cuentan).
  countsTowardCap: (course: Course) => boolean
  // Cursos que se pueden mover sin pensar en el pensum (CBU, CLE, electivas): se prefieren.
  isFreeMove?: (course: Course) => boolean
}

const isPlaced = (course: Course): course is Course & { semester: number } =>
  course.optionalGroup !== 'additional-courses' && typeof course.semester === 'number' && !Number.isNaN(course.semester)

/** Semestre efectivo de cada curso: el de los datos, o despues de su ultimo prerrequisito. */
function effectiveSemesters(courses: Course[]): Map<string, number> {
  const placed = courses.filter(isPlaced)
  const semesterOf = new Map(placed.map(course => [course.code, course.semester]))
  for (let pass = 0; pass < placed.length; pass++) {
    let changed = false
    for (const course of placed) {
      const current = semesterOf.get(course.code) ?? course.semester
      const latestPrereq = Math.max(-Infinity, ...course.prereq.filter(code => code !== course.code).map(code => semesterOf.get(code) ?? -Infinity))
      if (latestPrereq !== -Infinity && current <= latestPrereq) {
        semesterOf.set(course.code, latestPrereq + 1)
        changed = true
      }
    }
    if (!changed) break
  }
  return semesterOf
}

function loadsBySemester(courses: Course[], semesterOf: Map<string, number>, countsTowardCap: (course: Course) => boolean): Map<number, number> {
  const loads = new Map<number, number>()
  for (const course of courses) {
    const semester = semesterOf.get(course.code)
    if (semester === undefined || !countsTowardCap(course)) continue
    loads.set(semester, (loads.get(semester) ?? 0) + (course.credits || 0))
  }
  return loads
}

export function balanceAutoCreditOverloads({ officialCourses, courses, normalCap, countsTowardCap, isFreeMove }: BalanceOptions): Course[] {
  const officialLoads = loadsBySemester(officialCourses, effectiveSemesters(officialCourses), countsTowardCap)
  const semesterOf = effectiveSemesters(courses)
  const loads = loadsBySemester(courses, semesterOf, countsTowardCap)
  const semesters = Array.from(new Set(semesterOf.values())).sort((a, b) => a - b)
  if (semesters.length === 0) return courses

  const allowed = (semester: number): number => {
    const cap = normalCap(semester)
    if (cap === null) return Infinity
    return Math.max(cap, officialLoads.get(semester) ?? 0)
  }

  const placed = courses.filter(course => semesterOf.has(course.code))
  const dependentsOf = new Map<string, Course[]>()
  for (const course of placed) {
    for (const prereq of course.prereq) dependentsOf.set(prereq, [...(dependentsOf.get(prereq) ?? []), course])
  }
  const hasCoreqLinks = (course: Course) =>
    course.coreq.length > 0 || placed.some(other => other.coreq.includes(course.code))

  const [first, last] = [semesters[0], semesters[semesters.length - 1]]
  const maxMoves = placed.length
  let moves = 0

  for (const semester of semesters) {
    while ((loads.get(semester) ?? 0) > allowed(semester) && moves < maxMoves) {
      type Option = { course: Course; target: number }
      const options: Option[] = []

      for (const course of placed) {
        if (semesterOf.get(course.code) !== semester) continue
        if (!countsTowardCap(course) || !(course.credits > 0)) continue
        if (hasCoreqLinks(course)) continue

        const latestPrereq = Math.max(first - 1, ...course.prereq.map(code => semesterOf.get(code) ?? first - 1))
        const earliestDependent = Math.min(last + 1, ...(dependentsOf.get(course.code) ?? []).map(dep => semesterOf.get(dep.code) ?? last + 1))

        for (let target = first; target <= last; target++) {
          if (target === semester || target <= latestPrereq || target >= earliestDependent) continue
          if ((loads.get(target) ?? 0) + course.credits > allowed(target)) continue
          options.push({ course, target })
        }
      }

      if (options.length === 0) break

      // El semestre mas cercano; a igual distancia, uno anterior (suele ser el cupo que quedo
      // libre); luego cursos de libre movimiento, con menos dependientes y los ultimos del semestre.
      const order = new Map(placed.map((course, index) => [course.code, index]))
      options.sort((a, b) =>
        Math.abs(a.target - semester) - Math.abs(b.target - semester) ||
        a.target - b.target ||
        Number(Boolean(isFreeMove?.(b.course))) - Number(Boolean(isFreeMove?.(a.course))) ||
        (dependentsOf.get(a.course.code)?.length ?? 0) - (dependentsOf.get(b.course.code)?.length ?? 0) ||
        (order.get(b.course.code) ?? 0) - (order.get(a.course.code) ?? 0)
      )

      const { course, target } = options[0]
      semesterOf.set(course.code, target)
      loads.set(semester, (loads.get(semester) ?? 0) - course.credits)
      loads.set(target, (loads.get(target) ?? 0) + course.credits)
      moves += 1
    }
  }

  // Sin reacomodos no se toca nada (el mapa ya corre los cursos por prerrequisitos por su cuenta).
  if (moves === 0) return courses

  // Solo se reescribe el semestre de los cursos que terminan en otro lugar.
  let changed = false
  const result = courses.map(course => {
    const semester = semesterOf.get(course.code)
    if (semester === undefined || semester === course.semester) return course
    changed = true
    return { ...course, semester }
  })
  return changed ? result : courses
}
