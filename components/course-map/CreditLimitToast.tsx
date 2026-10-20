'use client'

import { motion } from 'framer-motion'

export type CreditLimitRejection = {
  id: number
  items: Array<{ semester: number; total: number; max: number }>
}

type CreditLimitToastProps = {
  rejection: CreditLimitRejection
  displayLabelBySemester: Map<number, string | undefined>
  onClose: () => void
  theme: 'dark' | 'light'
}

/** Mensaje flotante cuando un movimiento se rechaza por pasar el maximo de creditos. */
export default function CreditLimitToast({ rejection, displayLabelBySemester, onClose, theme }: CreditLimitToastProps) {
  const isDark = theme === 'dark'
  const label = (semester: number) => displayLabelBySemester.get(semester) ?? `Semestre ${semester}`
  const single = rejection.items.length === 1 ? rejection.items[0] : null

  return (
    <motion.div
      key={rejection.id}
      role="alert"
      data-testid="credit-limit-toast"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className={`print:hidden fixed inset-x-3 bottom-4 z-[60] mx-auto flex max-w-md items-start gap-3 rounded-2xl border p-3 shadow-xl sm:bottom-6 ${
        isDark ? 'border-rose-500/50 bg-slate-950 text-rose-100' : 'border-rose-300 bg-white text-rose-900'
      }`}
    >
      <span
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-rose-500 text-base font-bold text-white"
        aria-hidden="true"
      >
        !
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-bold">
          {single ? `${label(single.semester)} ya está lleno` : 'Esos semestres ya están llenos'}
        </p>
        {single ? (
          <p className={isDark ? 'text-rose-200/90' : 'text-rose-800'}>
            Quedaría con {single.total} créditos y el máximo es {single.max}, incluso estando extracreditado. Quita o mueve una materia de ese semestre primero.
          </p>
        ) : (
          <ul className={`mt-0.5 list-disc pl-4 ${isDark ? 'text-rose-200/90' : 'text-rose-800'}`}>
            {rejection.items.map(item => (
              <li key={item.semester}>{label(item.semester)}: quedaría con {item.total} de {item.max} créditos máximos.</li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso"
        className={`rounded-md px-1.5 text-lg leading-none ${isDark ? 'text-rose-200 hover:bg-rose-500/20' : 'text-rose-700 hover:bg-rose-100'}`}
      >
        ×
      </button>
    </motion.div>
  )
}
