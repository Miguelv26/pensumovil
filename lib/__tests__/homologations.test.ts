import { describe, expect, it, vi } from 'vitest'

import {
  calculateHomologationCredits,
  getHomologationsDataset,
  getNewEquivalents,
  getOldEquivalents,
} from '@/lib/homologations'

describe('getHomologationsDataset', () => {
  it('loads the real ISIS homologations dataset', () => {
    const data = getHomologationsDataset('ingenieria', 'isis', 'homologations-isis.json')

    expect(data.newToOld['ISIS-2111']).toEqual(['ISIS-1106'])
    expect(data.oldToNew['ISIS-1106']).toEqual(['ISIS-2111'])
  })

  it('throws a descriptive error when the file does not exist', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(() => getHomologationsDataset('ingenieria', 'isis', 'no-existe.json')).toThrow(
      /No se pudo cargar homologaciones: ingenieria\/isis\/no-existe\.json/
    )

    warnSpy.mockRestore()
  })
})

describe('getOldEquivalents / getNewEquivalents', () => {
  const data = getHomologationsDataset('ingenieria', 'isis', 'homologations-isis.json')

  it('resolves known mappings in both directions', () => {
    expect(getOldEquivalents(data, 'ISIS-2111')).toEqual(['ISIS-1106'])
    expect(getNewEquivalents(data, 'ISIS-1106')).toEqual(['ISIS-2111'])
  })

  it('returns an empty array for a code with no equivalents', () => {
    expect(getOldEquivalents(data, 'NO-EXISTE')).toEqual([])
    expect(getNewEquivalents(data, 'NO-EXISTE')).toEqual([])
  })
})

describe('calculateHomologationCredits', () => {
  it('applies the declarative 300-series partial rule when a ruleset is provided', () => {
    const result = calculateHomologationCredits('ELEC-PROF-1', 'ISIS-3425', 'isis-old')

    expect(result.credits).toBe(3)
    expect(result.isPartialHomologation).toBe(true)
    expect(result.warning).toMatch(/ISIS-3425/)
  })

  it('does not apply the partial rule when the old code does not match the series pattern', () => {
    const result = calculateHomologationCredits('ELEC-PROF-1', 'ISIS-1106', 'isis-old')

    expect(result.credits).toBe(3)
    expect(result.isPartialHomologation).toBe(false)
    expect(result.warning).toBeUndefined()
  })

  it('does not apply the partial rule when the old code matches the pattern but the new course is not an elective', () => {
    const result = calculateHomologationCredits('CURSO-REGULAR', 'ISIS-3425', 'isis-old')

    expect(result.credits).toBe(3)
    expect(result.isPartialHomologation).toBe(false)
    expect(result.warning).toBeUndefined()
  })

  it('falls back to the legacy hardcoded rule when no ruleset is provided', () => {
    const result = calculateHomologationCredits('ELEC-PROF-1', 'ISIS-3425')

    expect(result.isPartialHomologation).toBe(true)
    expect(result.warning).toBeDefined()
  })

  it('falls back to the legacy rule when the ruleset is unknown to the catalog', () => {
    const result = calculateHomologationCredits('ELEC-PROF-1', 'ISIS-3425', 'ruleset-que-no-existe')

    expect(result.isPartialHomologation).toBe(true)
  })

  it('returns a full homologation by default for unrelated codes', () => {
    const result = calculateHomologationCredits('ALGO-1', 'OTRO-1', 'isis-2025')

    expect(result).toEqual({ credits: 3, warning: undefined, isPartialHomologation: false })
  })
})
