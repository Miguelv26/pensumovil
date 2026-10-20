import { describe, expect, it } from 'vitest'
import { loadAllCoursesFromCatalog } from '@/lib/careerCatalogResolver'
import { getElectivesInfoContent } from '@/lib/electivesInfoRegistry'
import {
  CAREER_GENERAL_EDUCATION_COMPLIANCE,
  computeGeneralEducationProgress,
  getGeneralEducationComplianceOptions,
  type GeneralEducationProgress,
} from '@/lib/generaleducationrequirements'
import { resolveCountedCompletedCourses } from '@/lib/services/optionalCoursesService'
import type { OptionalCourseChoice } from '@/lib/storage'
import type { Course } from '@/lib/types'

const coursesFiles = loadAllCoursesFromCatalog()
const isis2026 = coursesFiles['ingenieria/isis/courses-isis-2026.json'].courses
const isis2025 = coursesFiles['ingenieria/isis/courses-isis-2025.json'].courses

function pick(courses: Course[], codes: string[]): Course[] {
  return courses.filter(course => codes.includes(course.code))
}

function byRequirement(progress: GeneralEducationProgress[]) {
  return Object.fromEntries(progress.map(item => [item.requirement, item]))
}

function buildCourse(code: string, metadata?: Partial<Course>): Course {
  return { code, name: code, credits: 3, prereq: [], coreq: [], ...metadata }
}

describe('computeGeneralEducationProgress', () => {
  it('sin cursos aprobados deja los 5 requisitos pendientes, en orden fijo', () => {
    const progress = computeGeneralEducationProgress(isis2026, [], { cbuModel: 'new-2026-2' })

    expect(progress.map(item => item.requirement)).toEqual([
      'cbu', 'constitucion', 'idioma-lectura', 'idioma-dominio', 'cle',
    ])
    expect(progress.every(item => item.status === 'pending')).toBe(true)

    const items = byRequirement(progress)
    expect(items.cbu).toMatchObject({ unit: 'credits', completed: 0, required: 15 })
    expect(items.cle).toMatchObject({ unit: 'credits', completed: 0, required: 6 })
    expect(items['idioma-lectura']).toMatchObject({ unit: 'courses', completed: 0, required: 1 })
  })

  it('con todo el pensum aprobado cumple los 5 requisitos (nuevo 2026-2 y antiguo)', () => {
    const cases: Array<[Course[], 'new-2026-2' | 'legacy-pre-2026-2']> = [
      [isis2026, 'new-2026-2'],
      [isis2025, 'legacy-pre-2026-2'],
    ]
    for (const [courses, cbuModel] of cases) {
      const progress = computeGeneralEducationProgress(courses, courses, { cbuModel })
      expect(progress.filter(item => item.status !== 'met'), cbuModel).toEqual([])
    }
  })

  it('cuenta créditos parciales de CLE', () => {
    const completed = pick(isis2026, ['CLE-1', 'CLE-2', 'CLE-3'])
    const { cle } = byRequirement(computeGeneralEducationProgress(isis2026, completed, { cbuModel: 'new-2026-2' }))

    expect(cle).toMatchObject({ status: 'pending', completed: 3, required: 6 })
  })

  it('los marcadores de idioma de 0 créditos cuentan al aprobarse', () => {
    const completed = pick(isis2026, ['RLEC'])
    const items = byRequirement(computeGeneralEducationProgress(isis2026, completed, { cbuModel: 'new-2026-2' }))

    expect(items['idioma-lectura'].status).toBe('met')
    expect(items['idioma-dominio'].status).toBe('pending')
  })

  it('no incluye Español: Escritura y CCOM-1100 no cumplen ese requisito (es la Prueba de Logro)', () => {
    const newModel = computeGeneralEducationProgress(isis2026, pick(isis2026, ['CCOM-1100']), { cbuModel: 'new-2026-2' })
    const legacy = computeGeneralEducationProgress(isis2025, pick(isis2025, ['ESCR-1101', 'ESCR-1102']), { cbuModel: 'legacy-pre-2026-2' })

    for (const progress of [newModel, legacy]) {
      expect(progress.map(item => item.requirement)).not.toContain('espanol')
      expect(progress.every(item => item.status === 'pending')).toBe(true)
    }
  })

  it('exige aprobar todos los cursos del pensum con la etiqueta del requisito', () => {
    const pensum = [
      buildCourse('MARCADOR-1', { credits: 0, generalEducationTag: 'idioma-dominio' }),
      buildCourse('MARCADOR-2', { credits: 0, generalEducationTag: 'idioma-dominio' }),
    ]
    const options = { cbuModel: 'new-2026-2' as const }

    const one = byRequirement(computeGeneralEducationProgress(pensum, pensum.slice(0, 1), options))
    expect(one['idioma-dominio']).toMatchObject({ status: 'pending', completed: 1, required: 2 })

    const both = byRequirement(computeGeneralEducationProgress(pensum, pensum, options))
    expect(both['idioma-dominio']).toMatchObject({ status: 'met', completed: 2, required: 2 })
  })

  it('CBU sigue pendiente si alcanza los créditos pero falta un área obligatoria', () => {
    const completed = [
      buildCourse('CBUC-1101', { generalEducationTag: 'cbu-colombia' }),
      buildCourse('CBUH-1', { generalEducationTag: 'cbu-cultura-artes-humanidades' }),
      buildCourse('CBU1', { generalEducationTag: 'cbu-libre' }),
      buildCourse('CBU2', { generalEducationTag: 'cbu-libre' }),
      buildCourse('CBU3', { generalEducationTag: 'cbu-libre' }),
    ]
    const { cbu } = byRequirement(computeGeneralEducationProgress(isis2026, completed, { cbuModel: 'new-2026-2' }))

    expect(cbu).toMatchObject({ status: 'pending', completed: 15, required: 15 })
    expect(cbu.missingAreas).toEqual(['Ciencia, Tecnología y Sociedad'])
  })

  it('Constitución queda exenta cuando la carrera lo está (Derecho)', () => {
    const { constitucion } = byRequirement(
      computeGeneralEducationProgress([], [], { cbuModel: 'new-2026-2', constitucionExempt: true })
    )
    expect(constitucion.status).toBe('exempt')
  })

  it('un requisito que el pensum no trae sigue pendiente', () => {
    const { constitucion } = byRequirement(computeGeneralEducationProgress([], [], { cbuModel: 'new-2026-2' }))
    expect(constitucion).toMatchObject({ status: 'pending', completed: 0, required: 1 })
  })
})

describe('Prueba de Logro de Español', () => {
  it('solo se muestra en los pensums anteriores a 2026-20', () => {
    for (const [ruleset, options] of Object.entries(CAREER_GENERAL_EDUCATION_COMPLIANCE)) {
      const isLegacy = options.cbuModel === 'legacy-pre-2026-2'
      expect(Boolean(getElectivesInfoContent(ruleset).pruebaLogroEspanol), ruleset).toBe(isLegacy)
    }
  })
})

describe('getGeneralEducationComplianceOptions', () => {
  it('resuelve el modelo de CBU por ruleset y devuelve null si no está registrado', () => {
    expect(getGeneralEducationComplianceOptions('isis-2026-2')).toEqual({ cbuModel: 'new-2026-2' })
    expect(getGeneralEducationComplianceOptions('isis-old')).toEqual({ cbuModel: 'legacy-pre-2026-2' })
    expect(getGeneralEducationComplianceOptions('desconocido')).toBeNull()
    expect(getGeneralEducationComplianceOptions(undefined)).toBeNull()
  })
})

describe('avance en requisitos con homologaciones y cursos optativos', () => {
  const courseMap = new Map(isis2026.map(course => [course.code, course]))

  function progressFor(params: {
    completed: string[]
    optionalChoices?: OptionalCourseChoice[]
    homologations?: Map<string, string>
    extraCourses?: Course[]
  }) {
    const map = new Map(courseMap)
    params.extraCourses?.forEach(course => map.set(course.code, course))
    const optionalChoices = new Map((params.optionalChoices ?? []).map(choice => [choice.courseCode, choice]))
    const replacedByMap = new Map(
      (params.optionalChoices ?? []).filter(choice => choice.replacesCourse).map(choice => [choice.replacesCourse!, choice.courseCode])
    )
    const counted = resolveCountedCompletedCourses({
      completedCourses: new Set(params.completed),
      courseMap: map,
      optionalChoices,
      replacedByMap,
      homologations: params.homologations ?? new Map(),
      inverseHomologations: new Map(),
    })
    return byRequirement(computeGeneralEducationProgress(isis2026, counted, { cbuModel: 'new-2026-2' }))
  }

  it('un curso optativo elegido como CLE cuenta con sus créditos en el cupo que reemplaza', () => {
    const extra = buildCourse('ARTE-1001', { credits: 3, optionalGroup: 'additional-courses' })
    const { cle } = progressFor({
      completed: ['ARTE-1001', 'CLE-1', 'CLE-2', 'CLE-3'],
      optionalChoices: [{ courseCode: 'ARTE-1001', countAs: 'cle', replacesCourse: 'CLE-1' }],
      extraCourses: [extra],
    })

    // CLE-1 queda reemplazado: cuentan CLE-2, CLE-3 y los 3 créditos del curso optativo.
    expect(cle).toMatchObject({ completed: 5, required: 6 })
  })

  it('un curso adicional homologado como electiva científica no suma CLE', () => {
    const extra = buildCourse('FISI-9999', { credits: 3, optionalGroup: 'additional-courses' })
    const cientifica = buildCourse('ELEC-CIEN-1', { credits: 3 })
    const { cle } = progressFor({
      completed: ['FISI-9999', 'ELEC-CIEN-1'],
      // El modal guarda countAs 'cle' también al reemplazar una electiva científica.
      optionalChoices: [{ courseCode: 'FISI-9999', countAs: 'cle', replacesCourse: 'ELEC-CIEN-1' }],
      extraCourses: [extra, cientifica],
    })

    expect(cle.completed).toBe(0)
  })

  it('un curso homologado cuenta con los créditos de la homologación', () => {
    const { cle } = progressFor({
      completed: ['CLE-1'],
      homologations: new Map([['CLE-1', 'CURSO-ANTIGUO']]),
    })

    expect(cle.completed).toBe(3)
  })
})
