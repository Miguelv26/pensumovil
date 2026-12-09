'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

export type PensumEntry = 'calculo' | 'precalculo'

export type PensumVariant = {
  entry: PensumEntry
  href: string
  description: string
  typeLabel: string
  totalCredits: number
  totalSemesters: number
}

type PensumVariantCardProps = {
  title: string
  variants: PensumVariant[]
  feature?: boolean
}

// Preferencia compartida por todas las tarjetas: quien ingreso con Precalculo lo ve en todos los pensums.
const ENTRY_STORAGE_KEY = 'pensum-entry-preference'
const ENTRY_EVENT = 'pensum-entry-change'

const ENTRY_LABELS: Record<PensumEntry, string> = {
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

function saveEntry(entry: PensumEntry) {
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

/** Tarjeta de un pensum con dos versiones de ingreso (Calculo Diferencial o Precalculo). */
export default function PensumVariantCard({ title, variants, feature = false }: PensumVariantCardProps) {
  // En el servidor (y en el primer render) siempre Calculo; luego, la preferencia guardada.
  const entry = useSyncExternalStore(subscribeEntry, readEntry, () => 'calculo' as PensumEntry)

  const current = variants.find(variant => variant.entry === entry) ?? variants[0]

  return (
    // overflow: clip y no hidden: el adorno ::after de la tarjeta sobresale, y con hidden el foco
    // de un boton desplaza el contenido de la tarjeta hacia la izquierda.
    // Toda la tarjeta abre el pensum, como las demas: el enlace del titulo se estira sobre ella
    // (::before) y solo el interruptor queda por encima para cambiar de version sin entrar.
    <div style={{ overflow: 'clip' }} className={`menu-option-card group relative flex cursor-pointer flex-col ${feature ? 'menu-option-card--feature min-h-[220px]' : 'min-h-[220px]'}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="menu-badge">Pensum</span>
        <div role="radiogroup" aria-label="Cómo ingresaste" className="menu-entry-switch relative z-10">
          {variants.map(variant => {
            const selected = variant.entry === current.entry
            return (
              <button
                key={variant.entry}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => saveEntry(variant.entry)}
              >
                {ENTRY_LABELS[variant.entry]}
              </button>
            )
          })}
        </div>
      </div>
      <Link href={current.href} aria-label={`Abrir ${title} (ingreso con ${ENTRY_LABELS[current.entry]})`} className="block before:absolute before:inset-0 before:content-['']">
        <h2 className={`${feature ? 'text-xl sm:text-2xl' : 'text-xl'} font-bold menu-copy-strong mb-1`}>{title}</h2>
      </Link>
      <p className="text-xs font-semibold menu-link mb-2">Ingreso con {ENTRY_LABELS[current.entry]}</p>
      <p className={`text-sm menu-copy mb-3 ${feature ? 'max-w-xl' : ''}`}>{current.description}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
        <div className={`menu-stat-card ${feature ? 'p-3' : 'p-2'}`}>
          <p className="menu-stat-label mb-1">Tipo</p>
          <p className={`${feature ? 'text-base' : 'text-xs'} font-bold menu-copy-strong`}>{current.typeLabel}</p>
        </div>
        <div className={`menu-stat-card ${feature ? 'p-3' : 'p-2'}`}>
          <p className="menu-stat-label mb-1">Créditos</p>
          <p className={`${feature ? 'text-base' : 'text-xs'} font-bold menu-copy-strong`}>{current.totalCredits}</p>
        </div>
        <div className={`menu-stat-card ${feature ? 'p-3' : 'p-2'} col-span-2 sm:col-span-1`}>
          <p className="menu-stat-label mb-1">Semestres</p>
          <p className={`${feature ? 'text-base' : 'text-xs'} font-bold menu-copy-strong`}>{current.totalSemesters}</p>
        </div>
      </div>
      <div className="mt-auto pt-2 flex items-center justify-between gap-3">
        {/* Solo texto: el enlace estirado del titulo ya cubre la tarjeta. */}
        {feature ? <span className="menu-button">Seleccionar vista</span> : <span />}
        <span className="text-sm font-semibold menu-link group-hover:opacity-80">
          {feature ? 'Ver detalle →' : 'Explorar versión →'}
        </span>
      </div>
    </div>
  )
}
