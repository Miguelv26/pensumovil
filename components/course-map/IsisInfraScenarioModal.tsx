'use client'

import { useState, type CSSProperties } from 'react'
import {
  BOX_3302_ALTERNATIVES,
  INFRA_COURSE_NAMES,
  SCENARIO_ROUTES,
  SCENARIO_SUMMARIES,
  type InfraScenario,
} from '@/lib/isisInfraTransition'

export type InfraAnswers = { seen1304: boolean; seen2203: boolean; seen1404or3302: boolean }

type Props = {
  initial: InfraAnswers
  onConfirm: (answers: InfraAnswers) => void
  onClose: () => void
  theme: 'dark' | 'light'
}

const scenarioOf = (answers: InfraAnswers): InfraScenario => (answers.seen1304 && answers.seen2203 ? 3 : answers.seen1304 ? 2 : 1)

/** Cuestionario corto del pensum antiguo: arma el escenario de infraestructura y la caja de ISIS-3302. */
const INFRA_BAND = { '--m-color': '#5E314B', '--m-cinta-texto': '#fff' } as CSSProperties

export default function IsisInfraScenarioModal({ initial, onConfirm, onClose }: Props) {
  const [answers, setAnswers] = useState<InfraAnswers>(initial)
  const scenario = scenarioOf(answers)
  const boxOpen = !answers.seen1304 && !answers.seen1404or3302

  const questions: Array<{ key: keyof InfraAnswers; label: string; disabled?: boolean }> = [
    { key: 'seen1304', label: '¿Ya aprobaste ISIS-1304 Fundamentos de Infraestructura Tecnológica?' },
    { key: 'seen2203', label: '¿Ya aprobaste ISIS-2203 Infraestructura Computacional?', disabled: !answers.seen1304 },
    { key: 'seen1404or3302', label: '¿Ya aprobaste ISIS-1404 TI en las Organizaciones o ISIS-3302 Modelado, Simulación y Optimización?' },
  ]

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Transición al pensum nuevo del DISC"
        onClick={(event) => event.stopPropagation()}
        className="m-modal max-h-[92svh] w-full max-w-2xl overflow-y-auto"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="m-modal-titulo">¿Qué materias del pensum antiguo ya viste?</h2>
            <p className="m-sub text-[14px]">Con esto armamos tu pensum con las reglas de transición del DISC. Lo puedes cambiar después.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="m-barra-icono">×</button>
        </div>

        <div>
          {questions.map(question => (
            <div key={question.key} className={`m-pregunta-fila ${question.disabled ? 'opacity-50' : ''}`}>
              <p>{question.label}</p>
              <div className="m-eleccion" role="radiogroup" aria-label={question.label}>
                {[true, false].map(value => (
                  <button
                    key={String(value)}
                    type="button"
                    role="radio"
                    aria-checked={answers[question.key] === value}
                    disabled={question.disabled}
                    onClick={() => setAnswers(current => ({ ...current, [question.key]: value, ...(question.key === 'seen1304' && !value ? { seen2203: false } : {}) }))}
                  >
                    {value ? 'Sí' : 'No'}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="m-rutas">
          {([1, 2, 3] as InfraScenario[]).map(option => {
            const active = option === scenario
            return (
              <div key={option} className={`m-ruta ${active ? 'tuya' : ''}`}>
                <p className="m-ruta-titulo">Escenario {option}{active ? ', el tuyo' : ''}</p>
                <p className="m-ruta-sub">{SCENARIO_SUMMARIES[option]}</p>
                {SCENARIO_ROUTES[option].map(code => (
                  <div key={code} className="m-tarjeta" style={INFRA_BAND}>
                    <span className="m-cinta">{code}<small>3 cr</small></span>
                    <span className="m-cuerpo">{INFRA_COURSE_NAMES[code]}</span>
                  </div>
                ))}
              </div>
            )
          })}
        </div>

        <div className="m-caja">
          <p className="font-bold">Caja de ISIS-3302 Modelado, Simulación y Optimización</p>
          {boxOpen ? (
            <p>Como no has visto ISIS-1404, ISIS-1304 ni ISIS-3302, también la puedes cumplir con {BOX_3302_ALTERNATIVES.map(alt => `${alt.code} ${alt.name}`).join(', ')}.</p>
          ) : (
            <p style={{ color: 'var(--m-suave)' }}>Solo se cumple con ISIS-3302, porque ya viste ISIS-1404, ISIS-1304 o ISIS-3302.</p>
          )}
        </div>

        <button type="button" onClick={() => onConfirm(answers)} className="m-boton m-boton-ancho mt-4">
          Ver mi pensum
        </button>
      </div>
    </div>
  )
}
