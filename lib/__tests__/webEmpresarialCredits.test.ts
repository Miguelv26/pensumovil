import { describe, expect, it } from 'vitest'
import { getCoursesDataset } from '@/lib/curriculum'
import { buildIndexes } from '@/lib/graph'
import { buildReplacedByMap, calculateCompletedCreditsByRules, calculateSemesterCreditsByRules } from '@/lib/services/optionalCoursesService'
import type { OptionalCourseChoice } from '@/lib/storage'
import type { Course } from '@/lib/types'

// "Una de las dos" del pensum antiguo de Sistemas: ISIS-3425 (Sistemas Empresariales) o ISIS-3710
// (Programacion con Tecnologias Web), ambas de 3 creditos en el semestre 6.
const courses = getCoursesDataset('ingenieria', 'isis', 'courses-isis-old.json').courses as Course[]
const indexes = buildIndexes(courses)
const bySemester: Record<number, Course[]> = {}
courses.forEach(course => { (bySemester[course.semester as number] ??= []).push(course) })
const semesterOrder = Object.keys(bySemester).map(Number).sort((a, b) => a - b)

function credits(completed: string[], choices: OptionalCourseChoice[] = []) {
  const completedCourses = new Set(completed)
  const optionalChoices = new Map(choices.map(choice => [choice.courseCode, choice]))
  const replacedByMap = buildReplacedByMap(optionalChoices)
  const common = { completedCourses, optionalChoices, replacedByMap, homologations: new Map<string, string>(), inverseHomologations: new Map<string, string>() }
  return {
    total: calculateCompletedCreditsByRules({ ...common, courseMap: indexes.courseMap }),
    ...(() => {
      const bySem = calculateSemesterCreditsByRules({ ...common, semesterOrder, laidOutCoursesBySemester: bySemester })
      return { semester6: bySem.get(6), semester7: bySem.get(7) }
    })(),
  }
}

describe('créditos de Web o Sistemas Empresariales', () => {
  it('counts 3 when only one of the two is approved', () => {
    expect(credits(['ISIS-3710'])).toMatchObject({ total: 3, semester6: 3 })
    expect(credits(['ISIS-3425'])).toMatchObject({ total: 3, semester6: 3 })
  })

  it('counts only one when both are approved without choosing how the second counts', () => {
    expect(credits(['ISIS-3710', 'ISIS-3425'])).toMatchObject({ total: 3, semester6: 3 })
  })

  // Como lo deja la app al elegir "como CLE": la segunda llena el grupo de tres CLE de 1 credito.
  it('counts the second one as 3 CLE credits filling the CLE group, whichever of the two it is', () => {
    const asCle = (code: string) => [{ courseCode: code, countAs: 'cle' as const, replacesCourse: 'CLE-1', alsoReplaces: ['CLE-2', 'CLE-3'] }]
    expect(credits(['ISIS-3710', 'ISIS-3425', 'CLE-1', 'CLE-2', 'CLE-3'], asCle('ISIS-3425'))).toMatchObject({ total: 6, semester6: 6 })
    expect(credits(['ISIS-3425', 'ISIS-3710', 'CLE-1', 'CLE-2', 'CLE-3'], asCle('ISIS-3710'))).toMatchObject({ total: 6, semester6: 6 })
  })

  // Como lo deja la app al elegir "como electiva profesional": llena el par EP-1 + EP-2 (2+2) y
  // cuenta 3 de 4.
  it('counts the second one as 3 of the 4 credits of the professional elective pair', () => {
    const asEp = (code: string) => [{ courseCode: code, countAs: 'electiva-prof' as const, replacesCourse: 'EP-1', alsoReplaces: ['EP-2'] }]
    expect(credits(['ISIS-3710', 'ISIS-3425', 'EP-1', 'EP-2'], asEp('ISIS-3425'))).toMatchObject({ total: 6, semester6: 3, semester7: 3 })
    expect(credits(['ISIS-3425', 'ISIS-3710', 'EP-1', 'EP-2'], asEp('ISIS-3710'))).toMatchObject({ total: 6, semester6: 3, semester7: 3 })
  })

  it('keeps counting a single 2-credit elective slot as 2 (choices saved before the pair was stored)', () => {
    expect(credits(['ISIS-3710', 'ISIS-3425', 'EP-1'], [{ courseCode: 'ISIS-3425', countAs: 'electiva-prof', replacesCourse: 'EP-1' }]))
      .toMatchObject({ total: 5, semester6: 3, semester7: 2 })
  })
})
