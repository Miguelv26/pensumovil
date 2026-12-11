/**
 * Requisitos de grado que no se pueden verificar contra el pensum y que el estudiante marca a mano
 * en "Requisitos de grado". Solo existen en los pensums anteriores a 2026-20:
 *   - Prueba de Logro de Español (todos los pensums antiguos).
 *   - 2 cursos tipo E y 2 creditos tipo Epsilon, solo si tenia 100+ creditos aprobados al iniciar
 *     2026-20 (lo decide la transicion: lib/generalEducationTransition.ts, `epsilon.applies`).
 */

export type ManualCheckId = 'prueba-espanol' | 'tipo-e-1' | 'tipo-e-2' | 'epsilon'

// Casillas marcadas (solo se guardan las marcadas).
export type ManualChecks = Partial<Record<ManualCheckId, true>>

export type ManualRequirementKey = 'prueba-espanol' | 'tipo-e' | 'epsilon'

export type ManualRequirement = {
  key: ManualRequirementKey
  label: string
  // Una casilla por curso o tramite (tipo E tiene dos).
  checks: Array<{ id: ManualCheckId; label: string; checked: boolean }>
  met: boolean
}

const CHECK_IDS: ManualCheckId[] = ['prueba-espanol', 'tipo-e-1', 'tipo-e-2', 'epsilon']

const REQUIREMENTS: Array<{ key: ManualRequirementKey; label: string; checks: Array<{ id: ManualCheckId; label: string }> }> = [
  { key: 'prueba-espanol', label: 'Prueba de Logro de Español', checks: [{ id: 'prueba-espanol', label: 'Presentada' }] },
  { key: 'tipo-e', label: 'Cursos tipo E', checks: [{ id: 'tipo-e-1', label: '1.º' }, { id: 'tipo-e-2', label: '2.º' }] },
  { key: 'epsilon', label: '2 créditos tipo Épsilon', checks: [{ id: 'epsilon', label: 'Cumplido' }] },
]

/** Limpia casillas que vienen de localStorage o de un enlace compartido (no confiables). */
export function sanitizeManualChecks(value: unknown): ManualChecks {
  const checks: ManualChecks = {}
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return checks
  for (const id of CHECK_IDS) {
    if ((value as Record<string, unknown>)[id] === true) checks[id] = true
  }
  return checks
}

export function hasManualChecks(checks: ManualChecks): boolean {
  return CHECK_IDS.some(id => checks[id])
}

export function toggleManualCheck(checks: ManualChecks, id: ManualCheckId): ManualChecks {
  const next = { ...checks }
  if (next[id]) delete next[id]
  else next[id] = true
  return next
}

/** Requisitos a mano que aplican al estudiante, con lo que ya marco. */
export function buildManualRequirements(
  applies: { pruebaEspanol: boolean; tipoEpsilon: boolean },
  checks: ManualChecks,
): ManualRequirement[] {
  return REQUIREMENTS
    .filter(requirement => (requirement.key === 'prueba-espanol' ? applies.pruebaEspanol : applies.tipoEpsilon))
    .map(requirement => {
      const items = requirement.checks.map(check => ({ ...check, checked: Boolean(checks[check.id]) }))
      return { key: requirement.key, label: requirement.label, checks: items, met: items.every(item => item.checked) }
    })
}
