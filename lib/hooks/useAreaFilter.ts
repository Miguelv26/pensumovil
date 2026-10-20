import { useCallback, useMemo, useState } from 'react'
import type { Course, CurriculumConfig } from '@/lib/types'
import { AREA_ACCENTS, resolveAreaAccentKey } from '@/lib/courseAccents'

/**
 * Agrupa el estado y la logica del panel de filtro por "Áreas" del mapa de cursos:
 * qué áreas existen para este pensum (via curriculumConfig.areas, con fallback global
 * para ISIS 2025/2026 por compatibilidad), cuáles están seleccionadas, y los handlers
 * para togglearlas.
 *
 * Extraido de CourseMap.tsx, donde vivía como ~10 piezas de estado/derivados dispersas
 * entre el bloque de useState inicial y la zona de cálculo de acentos de curso.
 */
export function useAreaFilter(curriculumConfig?: CurriculumConfig, courses: Course[] = []) {
  // Cerrado por defecto: abierto empujaba el mapa media pantalla hacia abajo.
  const [showAreasPanel, setShowAreasPanel] = useState(false)

  // ISIS 2025/2026 conserva un fallback global (AREA_ACCENTS) por compatibilidad con datos
  // existentes de antes de que curriculumConfig.areas existiera como campo.
  const isIsisLegacyAreaFallback = useMemo(() => {
    const rs = String(curriculumConfig?.ruleset ?? '').toLowerCase()
    const isYear = rs.includes('2025') || rs.includes('2026')
    const isSistemas = rs.includes('isis')
    return isYear && isSistemas
  }, [curriculumConfig?.ruleset])

  const areaSource = useMemo(() => {
    if (curriculumConfig?.areas && Object.keys(curriculumConfig.areas).length > 0) {
      return curriculumConfig.areas
    }
    return isIsisLegacyAreaFallback ? AREA_ACCENTS : {}
  }, [curriculumConfig, isIsisLegacyAreaFallback])

  const areaKeys = useMemo(() => Object.keys(areaSource), [areaSource])

  // Nombre original (con mayusculas y tildes) y cantidad de cursos de cada area en este pensum.
  const { areaLabels, areaCourseCounts } = useMemo(() => {
    const labels = new Map<string, string>()
    const counts = new Map<string, number>()
    for (const course of courses) {
      const categories = Array.isArray(course.category) ? course.category : course.category ? [course.category] : []
      for (const category of categories) {
        const key = resolveAreaAccentKey(category)
        if (!labels.has(key)) labels.set(key, category.trim())
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
    }
    return { areaLabels: labels, areaCourseCounts: counts }
  }, [courses])

  // El panel de "Áreas" aplica siempre que haya al menos un área configurada para este
  // pensum (por curriculumConfig.areas o por el fallback de ISIS), sin importar la carrera.
  const isAreaApplicable = areaKeys.length > 0

  const allAreasNormalized = useMemo(() => new Set(areaKeys.map(k => resolveAreaAccentKey(k))), [areaKeys])
  const [selectedAreas, setSelectedAreas] = useState<Set<string>>(() => new Set(allAreasNormalized))

  const toggleArea = useCallback((area: string) => {
    const key = resolveAreaAccentKey(area)
    setSelectedAreas(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const selectAllAreas = useCallback(() => setSelectedAreas(new Set(allAreasNormalized)), [allAreasNormalized])
  const clearAllAreas = useCallback(() => setSelectedAreas(new Set()), [])

  const getCourseAreas = useCallback((course?: Course | null): string[] => {
    if (!course) return []

    if (Array.isArray(course.category) && course.category.length > 0) {
      return course.category
    }

    if (typeof course.category === 'string' && course.category.trim().length > 0) {
      return [course.category]
    }

    return []
  }, [])

  return {
    showAreasPanel,
    setShowAreasPanel,
    isAreaApplicable,
    areaSource,
    areaKeys,
    areaLabels,
    areaCourseCounts,
    selectedAreas,
    toggleArea,
    selectAllAreas,
    clearAllAreas,
    getCourseAreas,
  }
}