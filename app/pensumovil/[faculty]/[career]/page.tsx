import { redirect } from 'next/navigation'
import { getAllCareerRoutes } from '@/lib/catalog'

export function generateStaticParams() {
  return getAllCareerRoutes()
}

export default async function PensumovilLegacyCareerPage({
  params,
}: {
  params: Promise<{ faculty: string; career: string }>
}) {
  const { faculty, career } = await params
  redirect(`/${faculty}/${career}`)
}
