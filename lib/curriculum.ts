import oldCurriculum from '@/data/courses-old.json'
import newCurriculum from '@/data/courses-2025.json'
import { CoursesDataset } from '@/lib/types'

export type CurriculumVersion = 'old' | '2025'

export const CURRICULUM_FILES: Record<CurriculumVersion, CoursesDataset> = {
  old: oldCurriculum,
  '2025': newCurriculum,
}

export const CURRICULUM_NAMES: Record<CurriculumVersion, string> = {
  old: 'Pensum Antiguo (antes de 2025-2)',
  '2025': 'Pensum Nuevo (2025-2 en adelante)',
}

const STORAGE_KEY = 'prereq-radar-curriculum'

export function getSelectedCurriculum(): CurriculumVersion {
  if (typeof window === 'undefined') return '2025'
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && (stored === 'old' || stored === '2025')) {
      return stored as CurriculumVersion
    }
  } catch {
    // Ignore errors
  }
  
  return '2025' // Default to new curriculum
}

export function setSelectedCurriculum(version: CurriculumVersion): void {
  if (typeof window === 'undefined') return
  
  try {
    localStorage.setItem(STORAGE_KEY, version)
  } catch {
    // Ignore storage errors
  }
}

export function getCurriculum(version: CurriculumVersion): CoursesDataset {
  return CURRICULUM_FILES[version]
}

