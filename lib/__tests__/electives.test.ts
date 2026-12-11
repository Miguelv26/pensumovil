import { describe, expect, it } from 'vitest'

import {
  getScienceElectiveOptionsBySemester,
  getScienceElectivesDataset,
  resolveScienceElectivesSemester,
} from '@/lib/scienceElectives'
import {
  getEngineeringElectiveOptionsBySemester,
  getEngineeringElectivesDataset,
  resolveEngineeringElectivesSemester,
} from '@/lib/engineeringElectives'

describe('science electives', () => {
  it('loads the real ISIS science electives dataset', () => {
    const dataset = getScienceElectivesDataset('ingenieria', 'isis')
    expect(dataset?.semesters['2025-2']).toBeDefined()
  })

  it('returns null for a career without declared electives', () => {
    expect(getScienceElectivesDataset('ingenieria', 'iqui')).toBeNull()
  })

  it('picks the default semester registered for a known ruleset', () => {
    const dataset = getScienceElectivesDataset('ingenieria', 'isis')
    expect(resolveScienceElectivesSemester('isis-2025', dataset)).toBe('2025-2')
  })

  it('falls back to the first semester key when the ruleset has no default mapping', () => {
    const dataset = getScienceElectivesDataset('ingenieria', 'isis')
    expect(resolveScienceElectivesSemester('ruleset-sin-default', dataset)).toBe(
      Object.keys(dataset!.semesters)[0]
    )
  })

  it('returns null when there is no dataset', () => {
    expect(resolveScienceElectivesSemester('isis-2025', null)).toBeNull()
    expect(resolveScienceElectivesSemester('isis-2025', undefined)).toBeNull()
  })

  it('returns the options for a known semester and an empty list otherwise', () => {
    const dataset = getScienceElectivesDataset('ingenieria', 'isis')
    expect(getScienceElectiveOptionsBySemester(dataset, '2025-2').length).toBeGreaterThan(0)
    expect(getScienceElectiveOptionsBySemester(dataset, 'semestre-que-no-existe')).toEqual([])
    expect(getScienceElectiveOptionsBySemester(null, '2025-2')).toEqual([])
    expect(getScienceElectiveOptionsBySemester(dataset, null)).toEqual([])
  })
})

describe('engineering electives', () => {
  it('loads the real ISIS engineering electives dataset', () => {
    const dataset = getEngineeringElectivesDataset('ingenieria', 'isis')
    expect(dataset?.semesters['2025-2']).toBeDefined()
  })

  it('returns null for a career without declared electives', () => {
    expect(getEngineeringElectivesDataset('ingenieria', 'iqui')).toBeNull()
  })

  it('picks the default semester registered for a known ruleset', () => {
    const dataset = getEngineeringElectivesDataset('ingenieria', 'isis')
    expect(resolveEngineeringElectivesSemester('isis-2025', dataset)).toBe('2025-2')
  })

  it('falls back to the first semester key when the ruleset has no default mapping', () => {
    const dataset = getEngineeringElectivesDataset('ingenieria', 'isis')
    expect(resolveEngineeringElectivesSemester('ruleset-sin-default', dataset)).toBe(
      Object.keys(dataset!.semesters)[0]
    )
  })

  it('returns null when there is no dataset', () => {
    expect(resolveEngineeringElectivesSemester('isis-2025', null)).toBeNull()
    expect(resolveEngineeringElectivesSemester('isis-2025', undefined)).toBeNull()
  })

  it('returns the options for a known semester and an empty list otherwise', () => {
    const dataset = getEngineeringElectivesDataset('ingenieria', 'isis')
    expect(getEngineeringElectiveOptionsBySemester(dataset, '2025-2').length).toBeGreaterThan(0)
    expect(getEngineeringElectiveOptionsBySemester(dataset, 'semestre-que-no-existe')).toEqual([])
    expect(getEngineeringElectiveOptionsBySemester(null, '2025-2')).toEqual([])
    expect(getEngineeringElectiveOptionsBySemester(dataset, null)).toEqual([])
  })
})
