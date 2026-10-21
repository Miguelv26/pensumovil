import { describe, expect, it } from 'vitest'

import { buildManualRequirements, hasManualChecks, sanitizeManualChecks, toggleManualCheck } from '@/lib/manualRequirements'

describe('requisitos que se marcan a mano', () => {
  it('only lists what applies to the student', () => {
    expect(buildManualRequirements({ pruebaEspanol: false, tipoEpsilon: false }, {})).toEqual([])
    expect(buildManualRequirements({ pruebaEspanol: true, tipoEpsilon: false }, {}).map(item => item.key)).toEqual(['prueba-espanol'])
    expect(buildManualRequirements({ pruebaEspanol: true, tipoEpsilon: true }, {}).map(item => item.key)).toEqual(['prueba-espanol', 'tipo-e', 'epsilon'])
  })

  it('needs both tipo E courses checked', () => {
    const applies = { pruebaEspanol: false, tipoEpsilon: true }
    const one = buildManualRequirements(applies, { 'tipo-e-1': true })
    expect(one.find(item => item.key === 'tipo-e')).toMatchObject({ met: false })
    const both = buildManualRequirements(applies, { 'tipo-e-1': true, 'tipo-e-2': true, epsilon: true })
    expect(both.every(item => item.met)).toBe(true)
  })

  it('toggles a check on and off', () => {
    const on = toggleManualCheck({}, 'epsilon')
    expect(on).toEqual({ epsilon: true })
    expect(hasManualChecks(toggleManualCheck(on, 'epsilon'))).toBe(false)
  })

  it('keeps only known checks set to true', () => {
    expect(sanitizeManualChecks({ 'prueba-espanol': true, 'tipo-e-2': 'si', otra: true })).toEqual({ 'prueba-espanol': true })
    expect(sanitizeManualChecks(null)).toEqual({})
    expect(sanitizeManualChecks(['epsilon'])).toEqual({})
  })
})
