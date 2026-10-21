'use client'

import {
  NEW_CBU_CREDITS,
  TRANSITION_MAX_COUNTED_COMMUNICATION_CREDITS,
  TRANSITION_MIN_COMMUNICATION_PLUS_CBU_CREDITS,
  TRANSITION_OFFICIAL_URL,
  TRANSITION_QUIZ_URL,
  type TransitionEvaluation,
} from '@/lib/generalEducationTransition'

const CASES: Array<{ number: 1 | 2 | 3 | 4 | 5; title: string; summary: string }> = [
  { number: 1, title: 'Caso #1', summary: 'Tienes Escritura I y II y el común de Colombia, pero aún no 5 CBU (tabla 1).' },
  { number: 2, title: 'Caso #2', summary: 'Tienes Escritura I y II, pero no el común de Colombia (tabla 2).' },
  { number: 3, title: 'Caso #3', summary: 'Tienes 5 CBU con Colombia, pero no 12 créditos o no 2 áreas: un CBU adicional (tabla 3).' },
  { number: 4, title: 'Caso #4', summary: 'Tienes Escritura I pero no II: Escritura II en 2026-19/20 o Pensar, Comunicar y Colaborar. Luego revisa los casos 1, 2 y 3.' },
  { number: 5, title: 'Caso #5', summary: 'No tienes Escritura I ni II: Pensar, Comunicar y Colaborar. Luego revisa los casos 1, 2 y 3.' },
]

type TransitionCaseModalProps = {
  evaluation: TransitionEvaluation
  steps: string[]
  onClose: () => void
  theme: 'dark' | 'light'
}

function Check({ ok, isDark }: { ok: boolean; isDark: boolean }) {
  return ok ? (
    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 border-emerald-500 text-emerald-600" aria-label="aprobado">✓</span>
  ) : (
    <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 ${isDark ? 'border-orange-400 text-orange-300' : 'border-orange-400 text-orange-500'}`} aria-label="pendiente">✕</span>
  )
}

/** "¿Cual es mi caso?": la infografia de la transicion con el caso del estudiante resaltado. */
export default function TransitionCaseModal({ evaluation, steps, onClose, theme }: TransitionCaseModalProps) {
  const isDark = theme === 'dark'
  const { approved, plan } = evaluation
  const muted = isDark ? 'text-slate-400' : 'text-slate-500'
  const card = isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'

  const checklist = [
    { label: 'Escritura Universitaria I (2 créditos)', ok: approved.escrituraI || approved.pcc },
    { label: approved.pcc ? 'Pensar, Comunicar y Colaborar (3 créditos)' : 'Escritura Universitaria II (2 créditos)', ok: approved.escrituraII || approved.pcc },
    { label: 'Curso común de Colombia: espacio, tiempo, diferencia', ok: approved.colombia },
    { label: '5 CBU aprobados', ok: evaluation.rules.find(rule => rule.key === 'cbu-count')?.met ?? false },
    { label: '12 créditos aprobados en CBU', ok: evaluation.rules.find(rule => rule.key === 'cbu-credits')?.met ?? false },
    { label: 'CBU aprobados en al menos 2 áreas', ok: evaluation.rules.find(rule => rule.key === 'cbu-areas')?.met ?? false },
  ]

  const newCbuCredits = plan.newCbus * NEW_CBU_CREDITS + (plan.needsColombia ? NEW_CBU_CREDITS : 0)
  const pendingCbuCount = plan.newCbus + (plan.needsColombia ? 1 : 0)

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Transición 2026-20: tu caso"
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border p-4 text-sm sm:rounded-2xl ${
          isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-900'
        }`}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${muted}`}>Conoce la transición</p>
            <h2 className="text-lg font-bold leading-tight">
              {evaluation.complete
                ? 'Ya cumples la transición'
                : evaluation.caseNumber
                  ? `Estás en el caso #${evaluation.caseNumber}`
                  : 'Solo te falta CLE adicional'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className={`rounded-md px-2 py-1 text-xs font-semibold ${isDark ? 'bg-slate-800' : 'bg-white ring-1 ring-slate-200'}`}>
            Cerrar
          </button>
        </div>

        <p className={`mb-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          Si iniciaste tu carrera antes de la reforma (2026-20), para graduarte necesitas el componente de comunicación, el
          curso común de Colombia, al menos 5 CBU con 12 créditos en 2 áreas distintas (sin contar el común de Colombia), y{' '}
          {TRANSITION_MIN_COMMUNICATION_PLUS_CBU_CREDITS} créditos entre comunicación (cuentan máximo{' '}
          {TRANSITION_MAX_COUNTED_COMMUNICATION_CREDITS}) y CBU; si no los alcanzas, 1 o 2 créditos adicionales de CLE.
        </p>
        <p className={`mb-3 text-[13px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Los CBU antiguos (2 créditos) son CBCA, CBPC o CBCO; los nuevos (3 créditos, desde 2026-20) son CBUH (Culturas, Artes y
          Humanidades) o CBUT (Ciencia, Tecnología y Sociedad). Desde 2026-20 Colombia ya no es un área de CBU.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`rounded-xl border p-3 ${card}`}>
            <p className="mb-2 font-bold">Lo que llevas</p>
            <ul className="space-y-1.5">
              {checklist.map(item => (
                <li key={item.label} className="flex items-center gap-2 text-[13px]">
                  <Check ok={item.ok} isDark={isDark} />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={`rounded-xl border p-3 ${card}`}>
            <p className="mb-2 font-bold">Pasos a seguir</p>
            {steps.length > 0 ? (
              <ol className={`list-decimal space-y-1 pl-4 text-[13px] ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                {steps.map(step => <li key={step}>{step}</li>)}
              </ol>
            ) : (
              <p className="text-[13px] text-emerald-600">No te falta nada de la transición.</p>
            )}
          </div>
        </div>

        {(pendingCbuCount > 0 || plan.extraCleCredits > 0) && (
          <div className={`mt-3 overflow-x-auto rounded-xl border ${card}`}>
            <table className="w-full text-left text-[13px]">
              <thead className={isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}>
                <tr>
                  <th className="px-3 py-2 font-semibold">CBU aprobados</th>
                  <th className="px-3 py-2 font-semibold">CBU que debes aprobar</th>
                  <th className="px-3 py-2 font-semibold">Total CBU</th>
                  <th className="px-3 py-2 font-semibold">¿CLE adicional?</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-2">{approved.cbuCount} CBU ({approved.cbuCredits} cr)</td>
                  <td className="px-3 py-2">
                    {pendingCbuCount} CBU ({newCbuCredits} cr){plan.needsColombia ? ', incluido el común de Colombia' : ''}
                  </td>
                  <td className="px-3 py-2">{plan.projectedCbuCount} CBU ({plan.projectedCbuCredits} cr)</td>
                  <td className="px-3 py-2">
                    {plan.extraCleCredits > 0
                      ? `Sí, ${plan.extraCleCredits} crédito${plan.extraCleCredits === 1 ? '' : 's'}`
                      : plan.surplusCredits > 0 ? `No (te sobran ${plan.surplusCredits})` : 'No'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className={`mt-3 rounded-xl border p-3 ${card}`}>
          <p className="mb-1 font-bold">Tipo E y Épsilon</p>
          <p className={`text-[13px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            Solo deben cumplirlos quienes tenían al menos 100 créditos aprobados al iniciar 2026-20.{' '}
            <strong>{evaluation.epsilon.applies ? 'Según tu respuesta, te aplican.' : 'Según tu respuesta, no te aplican.'}</strong>
          </p>
        </div>

        <details className={`mt-3 rounded-xl border p-3 ${card}`}>
          <summary className="cursor-pointer font-bold">Ver los 5 casos</summary>
          <ul className="mt-2 space-y-1.5">
            {CASES.map(item => {
              const active = item.number === evaluation.caseNumber || (evaluation.caseNumber !== item.number && item.number === evaluation.cbuCase)
              return (
                <li
                  key={item.number}
                  className={`rounded-lg px-2 py-1.5 text-[13px] ${active ? (isDark ? 'bg-indigo-500/20 text-indigo-100' : 'bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200') : ''}`}
                >
                  <span className="font-bold">{item.title}:</span> {item.summary}
                  {active && <span className="ml-1 text-[11px] font-bold uppercase">(tú)</span>}
                </li>
              )
            })}
          </ul>
        </details>

        <p className={`mt-3 text-[11px] ${muted}`}>
          Notas oficiales: en todos los casos se deben aprobar CBU en mínimo dos áreas, y todos deben aprobar mínimo 18 créditos
          entre CBU y el curso de comunicación. Esta guía es informativa; la verificación oficial la hace Registro.{' '}
          <a href={TRANSITION_OFFICIAL_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
            Ver la transición en Educación General
          </a>
          {' · '}
          <a href={TRANSITION_QUIZ_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
            Quiz oficial para conocer tu caso
          </a>
        </p>
      </div>
    </div>
  )
}
