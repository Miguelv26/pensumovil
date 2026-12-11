'use client'

import { useEffect } from 'react'

export type MoveNotice = {
  id: number
  text: string
  // Lo que ofrece el boton del aviso: deshacer el movimiento recien hecho o rehacer el deshecho.
  action: 'undo' | 'redo'
}

type MoveNoticeToastProps = {
  notice: MoveNotice
  onUndo: () => void
  onRedo: () => void
  onClose: () => void
}

const VISIBLE_MS = 7000

/** Aviso que aparece abajo al mover una materia (con Deshacer) o al deshacer (con Rehacer). */
export default function MoveNoticeToast({ notice, onUndo, onRedo, onClose }: MoveNoticeToastProps) {
  useEffect(() => {
    const timeout = setTimeout(onClose, VISIBLE_MS)
    return () => clearTimeout(timeout)
  }, [notice.id, onClose])

  return (
    <div key={notice.id} role="status" data-testid="move-notice" className="m-aviso-flotante print:hidden">
      <span>{notice.text}</span>
      <button type="button" onClick={notice.action === 'undo' ? onUndo : onRedo}>
        {notice.action === 'undo' ? 'Deshacer' : 'Rehacer'}
      </button>
    </div>
  )
}
