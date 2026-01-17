'use client'

import { useRouter } from 'next/navigation'
import PensumShell from '@/components/PensumShell'

export default function NuevoPage() {
  const router = useRouter()
  return <PensumShell mode="coursemap" curriculumVersion="2025" onBack={() => router.push('/ingenieria/isis')} />
}
