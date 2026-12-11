import { redirect } from 'next/navigation'
import { getAllViewRoutes } from '@/lib/catalog'

export function generateStaticParams() {
  return getAllViewRoutes()
}

export default async function PensumovilLegacyViewPage({
  params,
}: {
  params: Promise<{ faculty: string; career: string; view: string }>
}) {
  const { faculty, career, view } = await params
  redirect(`/${faculty}/${career}/${view}`)
}
