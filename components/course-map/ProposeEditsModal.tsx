'use client'

import { useMemo, useState } from 'react'
import { useTheme } from '@/lib/themeContext'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { summarizeEdits } from '@/lib/curriculumEdits'
import { buildProposalIssue, buildProposalIssueLink } from '@/lib/pensumProposal'

type ProposeEditsModalProps = {
  careerLabel?: string
  viewLabel?: string
  onClose: () => void
}

/** Arma un issue de GitHub prellenado con las ediciones para proponerlas al pensum oficial. */
export default function ProposeEditsModal({ careerLabel, viewLabel, onClose }: ProposeEditsModalProps) {
  const context = useCurriculumEditsContext()
  const { theme } = useTheme()
  const [source, setSource] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const summary = useMemo(() => (context ? summarizeEdits(context.edits, context.officialCourses) : []), [context])
  if (!context) return null

  const isDark = theme === 'dark'
  const canSubmit = source.trim().length >= 5 && summary.length > 0

  const handleOpen = () => {
    const issue = buildProposalIssue(context.edits, context.officialCourses, { careerLabel, viewLabel, source })
    const link = buildProposalIssueLink(issue)

    if (link.needsPaste) {
      // Se copia antes de abrir la pestana: ambas cosas deben pasar dentro del mismo clic, si no
      // el navegador bloquea el popup o el portapapeles.
      const copied = navigator.clipboard?.writeText(issue.cambios) ?? Promise.reject(new Error('sin portapapeles'))
      copied.then(
        () => setNotice('Tus cambios son muy largos para el enlace: los copiamos al portapapeles. Pégalos en el campo “Cambios” del issue.'),
        () => setNotice('Tus cambios son muy largos para el enlace y no pudimos copiarlos. Usa “Ver cambios” y cópialos a mano en el issue.'),
      )
    }

    window.open(link.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Proponer cambios al pensum oficial"
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[90svh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl border p-4 text-sm sm:rounded-2xl ${
          isDark ? 'border-slate-800 bg-slate-950 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-bold">Proponer cambios al pensum oficial</h2>
          <button type="button" onClick={onClose} className={`rounded-md px-2 py-1 text-xs font-semibold ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
            Cerrar
          </button>
        </div>

        <p className={isDark ? 'text-slate-300' : 'text-slate-600'}>
          Se abrirá un issue en GitHub con tus cambios. Un bot los valida y prepara la corrección; se publican para todos
          cuando el mantenedor la revisa y aprueba. Necesitas una cuenta de GitHub.
        </p>

        <div>
          <p className="mb-1 text-xs font-semibold">Cambios ({summary.length})</p>
          <ul className={`max-h-40 list-disc space-y-0.5 overflow-y-auto rounded-md p-2 pl-6 text-xs ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
            {summary.map(line => <li key={line}>{line}</li>)}
          </ul>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold">Fuente (obligatoria)</span>
          <textarea
            rows={3}
            value={source}
            onChange={(event) => setSource(event.target.value)}
            placeholder="Link al pensum oficial, al catálogo de cursos o explica de dónde sale el cambio."
            className={`w-full rounded-md border px-2 py-1.5 text-sm ${isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-300 bg-white'}`}
          />
        </label>

        {notice && <p role="status" className={`text-xs ${isDark ? 'text-amber-200' : 'text-amber-800'}`}>{notice}</p>}

        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleOpen}
          className="w-full rounded-lg bg-amber-500 px-3 py-2 font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Abrir propuesta en GitHub ↗
        </button>
      </div>
    </div>
  )
}
