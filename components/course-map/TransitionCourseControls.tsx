'use client'

import {
  cbuCourseTypeOptions,
  currentCbuCourseType,
  isNewCbu,
  TRANSITION_CBU_COURSE_TYPES,
  withCbuCourseType,
  withCbuKind,
  type TransitionCbuCourseType,
  type TransitionChoices,
} from '@/lib/generalEducationTransition'
import type { Course } from '@/lib/types'

type ChoicesUpdate = (choices: TransitionChoices) => TransitionChoices
type CbuRole = 'cbu' | 'colombia-comun'

// Curso comun de Colombia: CBCC-1177 de 2 cr (hasta 2026-20) o el nuevo de 3 cr (desde 2027-10).
const COLOMBIA_OPTIONS = [
  { kind: 'antiguo', prefix: 'CBCC', label: 'Colombia: espacio, tiempo, diferencia (CBCC-1177)' },
  { kind: 'nuevo', prefix: 'Nuevo', label: 'Nuevo curso común de Colombia (desde 2027-10)' },
] as const

type ChoiceOption = { key: string; prefix: string; label: string; selected: boolean; update: ChoicesUpdate }
type ChoiceGroup = { title: string; options: ChoiceOption[] }

function buildOptionGroups(course: Course, role: CbuRole, choices: TransitionChoices, showSelection: boolean): ChoiceGroup[] {
  const code = course.code
  if (role === 'colombia-comun') {
    const kind = isNewCbu(course, choices) ? 'nuevo' : 'antiguo'
    return COLOMBIA_OPTIONS.map(option => ({
      title: option.kind === 'antiguo' ? 'Versión de 2 créditos' : 'Versión de 3 créditos',
      options: [{
        key: option.kind,
        prefix: option.prefix,
        label: option.label,
        selected: showSelection && kind === option.kind,
        update: (current: TransitionChoices) => withCbuKind(current, code, option.kind),
      }],
    }))
  }
  const current = showSelection ? currentCbuCourseType(course, choices) : null
  const toOption = (type: TransitionCbuCourseType): ChoiceOption => ({
    key: type,
    prefix: type,
    label: TRANSITION_CBU_COURSE_TYPES[type].label,
    selected: current === type,
    update: (choicesNow: TransitionChoices) => withCbuCourseType(choicesNow, code, type),
  })
  const types = cbuCourseTypeOptions(course)
  return [
    { title: 'CBU antiguo · 2 créditos (hasta 2026-10)', options: types.filter(type => TRANSITION_CBU_COURSE_TYPES[type].kind === 'antiguo').map(toOption) },
    { title: 'CBU nuevo · 3 créditos (desde 2026-20)', options: types.filter(type => TRANSITION_CBU_COURSE_TYPES[type].kind === 'nuevo').map(toOption) },
  ].filter(group => group.options.length > 0)
}

type CbuChoiceListProps = {
  course: Course
  role: CbuRole
  choices: TransitionChoices
  // En el modal no se marca ninguna opcion hasta que el estudiante elige.
  showSelection: boolean
  onSelect: (update: ChoicesUpdate) => void
  theme: 'dark' | 'light'
}

function CbuChoiceList({ course, role, choices, showSelection, onSelect, theme }: CbuChoiceListProps) {
  const isDark = theme === 'dark'
  const groups = buildOptionGroups(course, role, choices, showSelection)
  return (
    <div className="space-y-2" role="radiogroup" aria-label={role === 'cbu' ? 'Curso con el que cumpliste el CBU' : 'Versión del curso común de Colombia'}>
      {groups.map(group => (
        <div key={group.title}>
          <p className={`mb-1 text-[10px] font-bold uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{group.title}</p>
          <div className="flex flex-col gap-1.5">
            {group.options.map(option => (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={option.selected}
                onClick={() => onSelect(option.update)}
                className={`flex min-h-[40px] items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                  option.selected
                    ? 'border-indigo-500 bg-indigo-500 font-semibold text-white'
                    : (isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800' : 'border-slate-200 bg-white hover:bg-slate-50')
                }`}
              >
                <span
                  className={`flex-shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                    option.selected ? 'bg-white/20' : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')
                  }`}
                >
                  {option.prefix}
                </span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

type TransitionCbuTypeModalProps = {
  course: Course
  role: CbuRole
  choices: TransitionChoices
  onChoose: (update: ChoicesUpdate) => void
  onClose: () => void
  theme: 'dark' | 'light'
}

/** Al marcar un CBU como aprobado: con que curso se cumplio (antiguo de 2 cr o nuevo de 3 cr, y su area). */
export function TransitionCbuTypeModal({ course, role, choices, onChoose, onClose, theme }: TransitionCbuTypeModalProps) {
  const isDark = theme === 'dark'
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Curso con el que cumpliste ${course.code}`}
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92svh] w-full max-w-sm space-y-3 overflow-y-auto rounded-t-2xl border p-4 sm:rounded-2xl ${isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}
      >
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{course.code}</p>
          <h2 className="text-base font-bold">
            {role === 'cbu' ? '¿Con qué curso cumpliste este CBU?' : '¿Qué curso común de Colombia viste?'}
          </h2>
          <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {role === 'cbu'
              ? 'Míralo en tu historial académico: el prefijo del código dice si es un CBU antiguo (2 créditos) o uno nuevo (3 créditos), y su área. La transición pide CBU en al menos 2 áreas.'
              : 'CBCC-1177 (2 créditos) se ofrece hasta 2026-20; el nuevo curso común (3 créditos), desde 2027-10.'}
          </p>
        </div>
        <CbuChoiceList course={course} role={role} choices={choices} showSelection={false} onSelect={onChoose} theme={theme} />
        <button type="button" onClick={onClose} className={`w-full rounded-lg px-3 py-2 text-xs font-semibold ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          Ahora no (cuenta como antiguo)
        </button>
      </div>
    </div>
  )
}

type TransitionCourseControlsProps = {
  course: Course
  completed: boolean
  role: CbuRole | 'escritura-2' | null
  choices: TransitionChoices
  onChange: (update: ChoicesUpdate) => void
  theme: 'dark' | 'light'
}

/** Controles de la transicion 2026-20 en el panel de detalle de un curso (pensums antiguos). */
export default function TransitionCourseControls({ course, completed, role, choices, onChange, theme }: TransitionCourseControlsProps) {
  const isDark = theme === 'dark'
  const box = `rounded-lg border p-2.5 text-xs ${isDark ? 'border-indigo-500/30 bg-indigo-500/5 text-slate-200' : 'border-indigo-200 bg-indigo-50/60 text-slate-700'}`
  const note = course.transitionNote

  if (role === 'escritura-2' && !completed) {
    return (
      <div className={box}>
        <p className="mb-1 font-bold">Transición 2026-20</p>
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={choices.escritura2026}
            onChange={(event) => onChange(current => ({ ...current, escritura2026: event.target.checked }))}
          />
          <span>La estoy viendo (o la vi) en 2026-19 o 2026-20. Si no, se cumple con Pensar, Comunicar y Colaborar.</span>
        </label>
      </div>
    )
  }

  if ((role === 'cbu' || role === 'colombia-comun') && completed) {
    const missingArea = role === 'cbu' && currentCbuCourseType(course, choices) === null
    return (
      <div className={`${box} space-y-2`}>
        <div>
          <p className="font-bold">Transición 2026-20</p>
          <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>
            {role === 'cbu' ? '¿Con qué curso cumpliste este CBU?' : '¿Qué versión viste?'}
          </p>
        </div>
        {missingArea && (
          <p className={`font-semibold ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Elige el curso para contar su área.</p>
        )}
        <CbuChoiceList course={course} role={role} choices={choices} showSelection onSelect={onChange} theme={theme} />
      </div>
    )
  }

  if (note) {
    return (
      <div className={box}>
        <p className="mb-0.5 font-bold">{course.transitionTitle ?? 'Transición 2026-20'}</p>
        <p>{note}</p>
      </div>
    )
  }

  return null
}
