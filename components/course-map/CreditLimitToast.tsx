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
      className="m-alerta print:hidden fixed inset-x-3 bottom-4 z-[60] mx-auto flex max-w-md items-start gap-3 p-3 sm:bottom-6"
    >
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-bold">
          {single ? `${label(single.semester)} ya está lleno` : 'Esos semestres ya están llenos'}
        </p>
        {single ? (
          <p style={{ color: 'var(--m-suave)' }}>
            Quedaría con {single.total} créditos y el máximo es {single.max}, incluso estando extracreditado. Quita o mueve una materia de ese semestre primero.
          </p>
        ) : (
          <ul className="mt-0.5 list-disc pl-4" style={{ color: 'var(--m-suave)' }}>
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
        className="m-barra-icono"
      >
        ×
      </button>
    </motion.div>
  )
}
