import { describe, expect, it } from 'vitest'
import officialData from '@/data/referencias/prerrequisitos-oficiales.json'
import { buildIndexes, calculateCourseStatuses } from '@/lib/graph'
import {
  createOfficialPrereqContext,
  evaluateOfficialPrerequisite,
  getOfficialPrerequisite,
  getOfficialPrerequisiteExpr,
  parseOfficialPrerequisite,
  type OfficialPrereqExpr,
} from '@/lib/officialPrerequisites'
import type { Course } from '@/lib/types'

const course = (code: string, prereq: string[] = [], extra: Partial<Course> = {}): Course => ({
  code,
  name: code,
  credits: 3,
  prereq,
  coreq: [],
  semester: 1,
  ...extra,
})

describe('parseOfficialPrerequisite', () => {
  it('devuelve null con texto vacío', () => {
    expect(parseOfficialPrerequisite('')).toBeNull()
    expect(parseOfficialPrerequisite('   ')).toBeNull()
    expect(parseOfficialPrerequisite(null)).toBeNull()
  })

  it('normaliza el código y reconoce un solo curso', () => {
    expect(parseOfficialPrerequisite(' ISIS 1225')).toEqual({ kind: 'course', code: 'ISIS-1225', concurrent: false })
  })

  it('Y liga más fuerte que O', () => {
    expect(parseOfficialPrerequisite('MATE 1207 O MATE 2711 Y MATE 1102')).toEqual({
      kind: 'any',
      items: [
        { kind: 'course', code: 'MATE-1207', concurrent: false },
        {
          kind: 'all',
          items: [
            { kind: 'course', code: 'MATE-2711', concurrent: false },
            { kind: 'course', code: 'MATE-1102', concurrent: false },
          ],
        },
      ],
    })
  })

  it('respeta paréntesis, el * de correquisito y los exámenes de idioma', () => {
    const expr = parseOfficialPrerequisite('(MATE 1203* O MATE 1204) Y (LENG 1156 O ENGL7  O RDOM1 )')
    expect(expr).toEqual({
      kind: 'all',
      items: [
        {
          kind: 'any',
          items: [
            { kind: 'course', code: 'MATE-1203', concurrent: true },
            { kind: 'course', code: 'MATE-1204', concurrent: false },
          ],
        },
        {
          kind: 'any',
          items: [
            { kind: 'course', code: 'LENG-1156', concurrent: false },
            { kind: 'exam', code: 'ENGL7', requirement: 'idioma-lectura-ingles' },
            { kind: 'exam', code: 'RDOM1', requirement: 'idioma-dominio' },
          ],
        },
      ],
    })
  })

  it('aplana grupos anidados del mismo tipo y tolera un paréntesis sin cerrar', () => {
    expect(parseOfficialPrerequisite('MUS070.0 Y (ISIS 1001 Y (ISIS 1002')).toEqual({
      kind: 'all',
      items: [
        { kind: 'exam', code: 'MUS070.0', requirement: null },
        { kind: 'course', code: 'ISIS-1001', concurrent: false },
        { kind: 'course', code: 'ISIS-1002', concurrent: false },
      ],
    })
  })

  it('interpreta todas las reglas del archivo oficial sin perder cursos', () => {
    const cursos = (officialData as unknown as { cursos: Record<string, { prerrequisitos_texto: string | null }> }).cursos
    const collectCodes = (expr: OfficialPrereqExpr): string[] =>
      expr.kind === 'course' ? [expr.code] : expr.kind === 'exam' ? [] : expr.items.flatMap(collectCodes)

    for (const [code, raw] of Object.entries(cursos)) {
      const text = raw.prerrequisitos_texto?.trim() ?? ''
      if (!text) continue
      const official = getOfficialPrerequisite(code)
      expect(official, `${code}: "${text}"`).not.toBeNull()
      const expected = (text.match(/[A-Z]{4}\s?\d{4}[A-Z]?/g) ?? []).map(token => token.replace(/^([A-Z]{4})\s?/, '$1-'))
      expect(collectCodes(official!.expr).sort(), code).toEqual(expected.sort())
    }
  })
})

describe('evaluateOfficialPrerequisite', () => {
  const expr = parseOfficialPrerequisite('(MATE 1203 O MATE 1204) Y FISI 1518* Y (LENG 1156 O ENGL7)')!
  const pensum = [
    course('MATE-1203'),
    course('MATE-1204'),
    course('FISI-1518', ['MATE-1203']),
    course('REQ-INGLES', [], { credits: 0, generalEducationTag: 'idioma-lectura-ingles' }),
  ]
  const map = new Map(pensum.map(c => [c.code, c]))
  const evaluate = (completed: string[]) => evaluateOfficialPrerequisite(expr, createOfficialPrereqContext(map, new Set(completed)))

  it('acepta cualquier alternativa de un grupo O', () => {
    expect(evaluate(['MATE-1204', 'FISI-1518', 'REQ-INGLES'])).toBe(true)
  })

  it('un curso con * cuenta si se puede inscribir al mismo tiempo', () => {
    // FISI-1518 no esta aprobado, pero su propia lista (MATE-1203) si: se puede ver al tiempo.
    expect(evaluate(['MATE-1203', 'REQ-INGLES'])).toBe(true)
    // Con MATE-1204 en lugar de MATE-1203, FISI-1518 todavia no se puede inscribir.
    expect(evaluate(['MATE-1204', 'REQ-INGLES'])).toBe(false)
  })

  it('la sección complementaria con * se da por cumplida aunque no esté en el pensum', () => {
    const withSection = parseOfficialPrerequisite('MATE 1203 Y MATE 1207C*')!
    const context = createOfficialPrereqContext(map, new Set(['MATE-1203']))
    expect(evaluateOfficialPrerequisite(withSection, context)).toBe(true)
    // Sin el *, una seccion complementaria no se puede marcar en el mapa: no se cumple.
    expect(evaluateOfficialPrerequisite(parseOfficialPrerequisite('MATE 1203 Y MATE 1207C')!, context)).toBe(false)
  })

  it('un examen de inglés se cumple con la casilla de requisito de inglés del pensum', () => {
    expect(evaluate(['MATE-1203', 'FISI-1518'])).toBe(false)
    expect(evaluate(['MATE-1203', 'FISI-1518', 'REQ-INGLES'])).toBe(true)
  })
})

describe('calculateCourseStatuses con regla oficial', () => {
  const pensum = [
    course('MATE-1203'),
    course('MATE-1204'),
    course('MATE-1207', ['MATE-1203']),
    course('ISIS-1001'),
    course('ISIS-2001', ['ISIS-1001']),
  ]
  const indexes = buildIndexes(pensum)
  const rules: Record<string, OfficialPrereqExpr | null> = {
    'MATE-1207': parseOfficialPrerequisite('MATE 1203 O MATE 1204'),
    // Regla oficial mas estricta que la lista del pensum: no debe bloquear nada.
    'ISIS-2001': parseOfficialPrerequisite('ISIS 1001 Y ISIS 9999'),
  }
  const getOfficialPrerequisite = (code: string) => rules[code] ?? null

  it('sin regla oficial, una alternativa no desbloquea el curso', () => {
    const statuses = calculateCourseStatuses(new Set(['MATE-1204']), indexes)
    expect(statuses.get('MATE-1207')).toBe('locked')
  })

  it('con regla oficial, otra opción del grupo O desbloquea el curso', () => {
    const statuses = calculateCourseStatuses(new Set(['MATE-1204']), indexes, { getOfficialPrerequisite })
    expect(statuses.get('MATE-1207')).toBe('unlocked')
  })

  it('la regla oficial nunca vuelve más estricto un curso', () => {
    const statuses = calculateCourseStatuses(new Set(['ISIS-1001']), indexes, { getOfficialPrerequisite })
    expect(statuses.get('ISIS-2001')).toBe('unlocked')
  })

  it('un curso sin regla en el archivo oficial no tiene regla', () => {
    expect(getOfficialPrerequisiteExpr('ZZZZ-0000')).toBeNull()
  })
})
