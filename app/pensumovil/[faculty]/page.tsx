import { redirect } from 'next/navigation'
import { getFaculties } from '@/lib/catalog'

export function generateStaticParams() {
  return getFaculties().map((f) => ({ faculty: f.id }))
}

export default async function PensumovilLegacyFacultyPage({
  params,
}: {
  params: Promise<{ faculty: string }>
}) {
  const { faculty } = await params
  redirect(`/${faculty}`)
}
