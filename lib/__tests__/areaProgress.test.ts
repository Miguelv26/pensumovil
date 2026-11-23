import { describe, expect, it } from 'vitest'
import { computeAreaProgress, getPrimaryArea, UNCATEGORIZED_AREA_LABEL } from '@/lib/areaProgress'
import type { Course } from '@/lib/types'

const course = (code: string, credits: number, category?: string | string[], extra: Partial<Course> = {}): Course => ({
  code,
  name: code,
  credits,
  prereq: [],
  coreq: [],
  semester: 1,
  category,
  ...extra,
})

describe('getPrimaryArea', () => {
  it('usa la primera categoría y tolera cursos sin categoría', () => {
    expect(getPrimaryArea(course('A', 3, ['Ciencias Básicas', 'Proyectos']))).toBe('Ciencias Básicas')
    expect(getPrimaryArea(course('B', 3, 'Educación General'))).toBe('Educación General')
    expect(getPrimaryArea(course('C', 3))).toBe(UNCATEGORIZED_AREA_LABEL)
    expect(getPrimaryArea(course('D', 3, ['  ']))).toBe(UNCATEGORIZED_AREA_LABEL)
  })
})

describe('computeAreaProgress', () => {
  const pensum = [
    course('MATE-1203', 3, 'Ciencias Básicas'),
    course('FISI-1518', 4, ['Ciencias básicas']), // misma area, otra capitalizacion
    course('ISIS-1221', 3, 'Programación'),
    course('CLE-1', 3, 'Educación General'),
    course('REQ-INGLES', 0, 'Requisitos'),
    course('EXTRA-1', 3, 'Otra', { optionalGroup: 'additional-courses' }),
  ]

  it('suma créditos del plan y aprobados por área, en el orden del pensum', () => {
    const counted = [pensum[0], pensum[2]]
    expect(computeAreaProgress(pensum, counted)).toEqual([
      { key: 'ciencias basicas', label: 'Ciencias Básicas', completedCredits: 3, totalCredits: 7 },
      { key: 'programacion', label: 'Programación', completedCredits: 3, totalCredits: 3 },
      { key: 'educacion general', label: 'Educación General', completedCredits: 0, totalCredits: 3 },
    ])
  })

  it('omite las áreas sin créditos y los cursos adicionales', () => {
    const keys = computeAreaProgress(pensum, []).map(area => area.key)
    expect(keys).not.toContain('requisitos')
    expect(keys).not.toContain('otra')
  })

  it('un optativo que reemplaza una casilla suma en el área de esa casilla', () => {
    const optional = course('EXTRA-1', 3, 'Otra', { optionalGroup: 'additional-courses' })
    const areas = computeAreaProgress(pensum, [optional], code => (code === 'EXTRA-1' ? 'CLE-1' : code))
    expect(areas.find(area => area.key === 'educacion general')?.completedCredits).toBe(3)
  })

  it('no pasa del total del área aunque los créditos contados sean más', () => {
    const homologated = { ...pensum[2], credits: 5 }
    expect(computeAreaProgress(pensum, [homologated]).find(area => area.key === 'programacion')).toMatchObject({
      completedCredits: 3,
      totalCredits: 3,
    })
  })
})
