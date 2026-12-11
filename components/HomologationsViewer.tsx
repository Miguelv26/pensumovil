'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import ThemeToggle from '@/components/ThemeToggle'
import { bandStyle } from '@/lib/catalogDisplay'
import { DISCLAIMER } from '@/lib/contact'
import type { Homologations } from '@/lib/homologations'

type Props = {
  data?: Homologations
  storageKey?: string
  sourceViewLabel?: string
  targetViewLabel?: string
  title?: string
  description?: string
  backHref?: string
  careerLabel?: string
}

// Cinta de la materia antigua (gris azulado) y de la nueva (azul), como en la pagina de la carrera.
const OLD_BAND = '#5D6A84'
const NEW_BAND = '#2E5AAC'

const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const withoutParentheses = (label: string) => label.replace(/\s*\([^)]*\)\s*$/, '').trim()

function CourseCard({ code, name, color }: { code: string; name: string; color: string }) {
  return (
    <div className="m-tarjeta" style={bandStyle(color)}>
      <span className="m-cinta">{code}</span>
      <span className="m-cuerpo">{name}</span>
    </div>
  )
}

/**
 * Homologaciones como malla: cada materia del pensum nuevo con la(s) del antiguo que la
 * reemplazan. Un curso del antiguo homologa solo uno del nuevo.
 */
export default function HomologationsViewer({
  data,
  sourceViewLabel = 'Pensum nuevo',
  targetViewLabel = 'Pensum antiguo',
  title,
  backHref,
  careerLabel,
}: Props) {
  const [query, setQuery] = useState('')
  const careerTitle = careerLabel ? careerLabel.replace(/\s*\([A-Z]{3,5}\)\s*$/, '') : 'Volver'

  const pairs = useMemo(() => {
    if (!data) return []
    return Object.keys(data.newToOld).sort().map(newCode => ({
      newCode,
      newName: data.newCourseNames?.[newCode] ?? newCode,
      old: data.newToOld[newCode].map(code => ({ code, name: data.oldCourseNames?.[code] ?? code })),
    }))
  }, [data])

  const visible = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return pairs
    return pairs.filter(pair =>
      [pair.newCode, pair.newName, ...pair.old.flatMap(old => [old.code, old.name])].some(text => normalize(text).includes(q)),
    )
  }, [pairs, query])

  if (!data) {
    return <div className="p-6">Cargando homologaciones…</div>
  }

  return (
    <main className="m-pagina">
      <div className="m-ventana">
        <div className="m-carrera">
          <div className="m-cab-fila">
            <div className="m-volver-fila">
              {backHref && <Link href={backHref} className="m-barra-icono m-volver" aria-label={`Volver a ${careerTitle}`} title={`Volver a ${careerTitle}`}>←</Link>}
              <nav className="m-migas" aria-label="Ruta">
                {backHref ? <Link href={backHref}>{careerTitle}</Link> : careerTitle}
                {' / '}Homologaciones
              </nav>
            </div>
            <ThemeToggle inline />
          </div>
          <h1>¿Qué materia equivale a cuál?</h1>
          <p className="m-sub">
            {title ? `${withoutParentheses(title)}. ` : ''}Cada materia del {withoutParentheses(targetViewLabel)} homologa una sola del {withoutParentheses(sourceViewLabel)}.
          </p>

          <label className="m-busca m-homolog-busca">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Busca una materia o su código" aria-label="Buscar materia" />
          </label>

          <div className="m-parejas" role="list">
            <p className="m-parejas-cab">{withoutParentheses(targetViewLabel)}</p>
            <span aria-hidden="true" />
            <p className="m-parejas-cab">{withoutParentheses(sourceViewLabel)}</p>
            {visible.map(pair => (
              <div className="m-pareja" role="listitem" key={pair.newCode}>
                <div className="m-pareja-lado">
                  {pair.old.map(old => <CourseCard key={old.code} code={old.code} name={old.name} color={OLD_BAND} />)}
                </div>
                <p className="m-pareja-flecha">
                  ↔
                  {pair.old.length > 1 && <small>{pair.old.length === 2 ? 'cualquiera de las dos' : `cualquiera de las ${pair.old.length}`}</small>}
                </p>
                <div className="m-pareja-lado">
                  <CourseCard code={pair.newCode} name={pair.newName} color={NEW_BAND} />
                </div>
              </div>
            ))}
          </div>
          {visible.length === 0 && <p className="m-vacio" style={{ padding: '16px 0' }}>Ninguna homologación tiene «{query}».</p>}
          <p className="m-aviso-legal">{DISCLAIMER}</p>
        </div>
      </div>
    </main>
  )
}
