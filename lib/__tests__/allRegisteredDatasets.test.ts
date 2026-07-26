import { describe, expect, it } from 'vitest'

import catalogData from '@/data/faculties/index.json'
import { getCoursesDataset } from '@/lib/curriculum'
import { getHomologationsDataset } from '@/lib/homologations'
import { getScienceElectivesDataset } from '@/lib/scienceElectives'
import { getEngineeringElectivesDataset } from '@/lib/engineeringElectives'

// Este archivo no valida reglas nuevas: usa las mismas validaciones que ya corren en
// produccion (getCoursesDataset, getHomologationsDataset, get*ElectivesDataset), pero las
// dispara para CADA dataset registrado en data/faculties/index.json, no solo para los que
// otros tests ya tocan de paso. Cierra el hueco senalado en la auditoria: agregar una
// carrera nueva con un JSON mal formado hoy solo se descubria al abrir esa vista puntual
// (o en el build estatico, si esa vista tiene generateStaticParams). Con esto, cualquier
// dataset roto falla aqui mismo en `npm run test:run`, que ya corre en CI en cada push/PR
// (.github/workflows/test.yml).

type Catalog = {
  faculties: Array<{
    id: string
    careers: Array<{
      id: string
      views: Array<{ id: string; kind: string; file: string }>
      electivesFiles?: { science: string; engineering: string }
    }>
  }>
}

const catalog = catalogData as Catalog

describe('every registered courses/homologations dataset', () => {
  for (const faculty of catalog.faculties) {
    for (const career of faculty.careers) {
      for (const view of career.views) {
        const label = `${faculty.id}/${career.id}/${view.file}`

        if (view.kind === 'coursemap') {
          it(`loads and validates courses dataset: ${label}`, () => {
            const dataset = getCoursesDataset(faculty.id, career.id, view.file)
            expect(Array.isArray(dataset.courses)).toBe(true)
            expect(dataset.courses.length).toBeGreaterThan(0)
          })
        }

        if (view.kind === 'homologations') {
          it(`loads and validates homologations dataset: ${label}`, () => {
            const dataset = getHomologationsDataset(faculty.id, career.id, view.file)
            expect(typeof dataset.newToOld).toBe('object')
            expect(typeof dataset.oldToNew).toBe('object')
          })
        }
      }
    }
  }
})

describe('every registered electives dataset', () => {
  for (const faculty of catalog.faculties) {
    for (const career of faculty.careers) {
      if (!career.electivesFiles) continue

      it(`loads and validates science electives dataset: ${faculty.id}/${career.id}/${career.electivesFiles.science}`, () => {
        const dataset = getScienceElectivesDataset(faculty.id, career.id)
        expect(dataset).not.toBeNull()
        expect(typeof dataset?.semesters).toBe('object')
      })

      it(`loads and validates engineering electives dataset: ${faculty.id}/${career.id}/${career.electivesFiles.engineering}`, () => {
        const dataset = getEngineeringElectivesDataset(faculty.id, career.id)
        expect(dataset).not.toBeNull()
        expect(typeof dataset?.semesters).toBe('object')
      })
    }
  }
})
