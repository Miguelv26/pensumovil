'use client'

import Link from 'next/link'
import { useMemo, useSyncExternalStore } from 'react'
import ThemeToggle from '@/components/ThemeToggle'
import { bandStyle } from '@/lib/catalogDisplay'
import { DISCLAIMER } from '@/lib/contact'
import { ENTRY_LABELS, saveEntry, useEntryPreference, type PensumEntry } from '@/lib/entryPreference'
import { getCompletedCourses } from '@/lib/storage'

export type VersionVariant = {
  entry: PensumEntry | null
  href: string
  storageKey: string
  credits: number
  semesters: number
}

export type VersionGroup = {
  key: string
  tag: string
  title: string
  description: string
  legacy: boolean
  variants: VersionVariant[]
}

type CareerVersionsProps = {
  facultyId: string
  facultyName: string
  careerName: string
  question: string
  groups: VersionGroup[]
  note?: string
  homologationsHref?: string
}

const ENTRIES: PensumEntry[] = ['calculo', 'precalculo']

function subscribeStorage(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

export default function CareerVersions({ facultyId, facultyName, careerName, question, groups, note, homologationsHref }: CareerVersionsProps) {
  const entry = useEntryPreference()
  const hasEntryChoice = groups.some(group => group.variants.length > 1)
  // El avance vive en este navegador; en el servidor (y al hidratar) no hay avance.
  const progressJson = useSyncExternalStore(
    subscribeStorage,
    () => JSON.stringify(groups.flatMap(group => group.variants)
      .filter(variant => {
        try { return getCompletedCourses(variant.storageKey).size > 0 } catch { return false }
      })
      .map(variant => variant.storageKey)),
    () => '[]',
  )
  const withProgress = useMemo(() => new Set<string>(JSON.parse(progressJson)), [progressJson])

  return (
    <main className="m-pagina">
      <div className="m-ventana">
        <div className="m-carrera">
          <div className="m-cab-fila">
            <div className="m-volver-fila">
              <Link href="/" className="m-barra-icono m-volver" aria-label="Volver a las carreras" title="Volver a las carreras">←</Link>
              <nav className="m-migas" aria-label="Ruta">
                <Link href="/">PensuMovil</Link> / <Link href={`/${facultyId}`}>{facultyName}</Link>
              </nav>
            </div>
            <ThemeToggle inline />
          </div>
          <h1>{careerName}</h1>
          <p className="m-sub">{facultyName}</p>

          {hasEntryChoice && (
            <>
              <p className="m-pregunta" id="pregunta-matematicas">¿Con qué matemáticas empezaste?</p>
              <div className="m-eleccion" role="radiogroup" aria-labelledby="pregunta-matematicas">
                {ENTRIES.map(option => (
                  <button key={option} type="button" role="radio" aria-checked={entry === option} onClick={() => saveEntry(option)}>
                    {ENTRY_LABELS[option]}
                  </button>
                ))}
              </div>
            </>
          )}

          {groups.length > 1 && <p className="m-pregunta">{question}</p>}
          {note && <p className="m-nota">{note}</p>}
          <div className="m-versiones" style={groups.length > 1 ? undefined : { marginTop: 24 }}>
            {groups.map(group => {
              const variant = group.variants.find(candidate => candidate.entry === entry) ?? group.variants[0]
              const resume = withProgress.has(variant.storageKey)
              const entryNote = variant.entry && group.variants.length > 1 ? `, con ${ENTRY_LABELS[variant.entry]}` : ''
              return (
                <Link
                  key={group.key}
                  href={variant.href}
                  className="m-tarjeta m-version"
                  style={bandStyle(group.legacy ? '#5D6A84' : '#2E5AAC')}
                  aria-label={`Abrir ${group.title}${entryNote}`}
                >
                  <span className="m-cinta">{group.tag}{variant.credits > 0 && <small>{variant.credits} cr</small>}</span>
                  <span className="m-cuerpo">
                    <b>{group.title}</b>
                    {group.description && <span>{group.description}</span>}
                  </span>
                  <span className="m-pie">
                    {resume ? 'Seguir donde ibas' : variant.semesters > 0 ? `${variant.semesters} semestres` : ''}
                    <b>Abrir</b>
                  </span>
                </Link>
              )
            })}
          </div>

          {homologationsHref && (
            <p className="m-otro">
              ¿El pensum cambió? <Link href={homologationsHref}>Mira qué materia equivale a cuál.</Link>
            </p>
          )}
          <p className="m-aviso-legal">{DISCLAIMER}</p>
        </div>
      </div>
    </main>
  )
}
