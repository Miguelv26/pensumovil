'use client'

import { useSyncExternalStore } from 'react'

export type PensumEntry = 'calculo' | 'precalculo'

// Preferencia compartida por todas las carreras: quien ingreso con Precalculo lo ve en todos los pensums.
const ENTRY_STORAGE_KEY = 'pensum-entry-preference'
const ENTRY_EVENT = 'pensum-entry-change'

export const ENTRY_LABELS: Record<PensumEntry, string> = {
  calculo: 'Cálculo Diferencial',
  precalculo: 'Precálculo',
}

function readEntry(): PensumEntry {
  try {
    return window.localStorage.getItem(ENTRY_STORAGE_KEY) === 'precalculo' ? 'precalculo' : 'calculo'
  } catch {
    return 'calculo'
  }
}

export function saveEntry(entry: PensumEntry) {
  try {
    window.localStorage.setItem(ENTRY_STORAGE_KEY, entry)
  } catch {
    // Sin almacenamiento: la eleccion dura mientras la pagina este abierta.
  }
  window.dispatchEvent(new Event(ENTRY_EVENT))
}

function subscribeEntry(onChange: () => void) {
  window.addEventListener(ENTRY_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(ENTRY_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Con que matematicas empezo el estudiante. En el servidor (y en el primer render) siempre Calculo. */
export function useEntryPreference(): PensumEntry {
  return useSyncExternalStore(subscribeEntry, readEntry, () => 'calculo' as PensumEntry)
}
