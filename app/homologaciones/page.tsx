'use client'

import { useRouter } from 'next/navigation'
import PensumShell from '@/components/PensumShell'

export default function HomologacionesPage() {
  const router = useRouter()
  return <PensumShell mode="homologations" onBack={() => router.push('/ingenieria/isis')} />
}
