'use client'

import { useRouter } from 'next/navigation'
import PensumShell from '@/components/PensumShell'

export default function AntiguoPage() {
  const router = useRouter()
  return <PensumShell mode="coursemap" curriculumVersion="old" onBack={() => router.push('/ingenieria/isis')} />
}
