import { describe, expect, it } from 'vitest'

import {
  getAllCareerRoutes,
  getAllViewRoutes,
  getCareer,
  getCareerViews,
  getFaculties,
  getFaculty,
} from '@/lib/catalog'

describe('getFaculties / getFaculty', () => {
  it('lists the real registered faculties', () => {
    const faculties = getFaculties()
    expect(faculties.map(f => f.id)).toContain('ingenieria')
  })

  it('resolves a known faculty and returns undefined for an unknown one', () => {
    expect(getFaculty('ingenieria')?.id).toBe('ingenieria')
    expect(getFaculty('no-existe')).toBeUndefined()
  })
})

describe('getCareer / getCareerViews', () => {
  it('resolves a known career and its views', () => {
    const career = getCareer('ingenieria', 'isis')
    expect(career?.name).toContain('Sistemas')

    const views = getCareerViews('ingenieria', 'isis')
    expect(views.map(v => v.id).sort()).toEqual(['2025', '2025-precalculo', '2026', '2026-precalculo', 'antiguo', 'antiguo-precalculo', 'homologaciones'])
  })

  it('returns undefined/empty for an unknown faculty or career', () => {
    expect(getCareer('ingenieria', 'no-existe')).toBeUndefined()
    expect(getCareerViews('ingenieria', 'no-existe')).toEqual([])
    expect(getCareerViews('no-existe', 'isis')).toEqual([])
  })
})

describe('getAllCareerRoutes / getAllViewRoutes', () => {
  it('includes every real registered career route', () => {
    const routes = getAllCareerRoutes()
    expect(routes).toEqual(
      expect.arrayContaining([
        { faculty: 'ingenieria', career: 'isis' },
        { faculty: 'ingenieria', career: 'iqui' },
      ])
    )

    const totalCareers = getFaculties().reduce((sum, f) => sum + f.careers.length, 0)
    expect(routes.length).toBe(totalCareers)
  })

  it('includes every real registered view route', () => {
    const routes = getAllViewRoutes()
    expect(routes).toEqual(
      expect.arrayContaining([
        { faculty: 'ingenieria', career: 'isis', view: '2025' },
        { faculty: 'ingenieria', career: 'isis', view: 'homologaciones' },
      ])
    )

    const totalViews = getFaculties().reduce(
      (sum, f) => sum + f.careers.reduce((s, c) => s + c.views.length, 0),
      0
    )
    expect(routes.length).toBe(totalViews)
  })
})
