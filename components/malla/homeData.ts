import type { HomeFaculty } from '@/components/malla/HomeMalla'
import { getFaculties } from '@/lib/catalog'
import { careerCode, careerShortName, facultyColor, facultyShortName, pensumCountLabel } from '@/lib/catalogDisplay'

/** Facultades y carreras del catalogo, listas para la malla del inicio. */
export function buildHomeFaculties(): HomeFaculty[] {
  return getFaculties().map(faculty => ({
    id: faculty.id,
    name: facultyShortName(faculty),
    color: facultyColor(faculty.id),
    careers: faculty.careers.map(career => ({
      facultyId: faculty.id,
      facultyName: faculty.name,
      id: career.id,
      code: careerCode(career),
      name: careerShortName(career),
      extra: pensumCountLabel(career),
      href: `/${faculty.id}/${career.id}`,
      viewIds: career.views.filter(view => view.kind === 'coursemap').map(view => view.id),
    })),
  }))
}
