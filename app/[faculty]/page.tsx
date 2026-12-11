import HomeMalla from '@/components/malla/HomeMalla'
import { buildHomeFaculties } from '@/components/malla/homeData'
import { getFaculties } from '@/lib/catalog'

export function generateStaticParams() {
  return getFaculties().map((f) => ({ faculty: f.id }))
}

/** Enlaces viejos a una facultad: la misma malla del inicio, solo con esa facultad. */
export default async function FacultyPage({
  params,
}: Readonly<{
  params: Promise<{ faculty: string }>
}>) {
  const { faculty: facultyId } = await params
  const faculties = buildHomeFaculties()
  const faculty = faculties.find(f => f.id === facultyId)
  return <HomeMalla faculties={faculty ? [faculty] : faculties} />
}
