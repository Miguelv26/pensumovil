'use client'

import Link from 'next/link'
import { useMemo, useState, useSyncExternalStore } from 'react'
import ThemeToggle from '@/components/ThemeToggle'
import { bandStyle } from '@/lib/catalogDisplay'
import { CONTACT_MAILTO, DISCLAIMER } from '@/lib/contact'
import { resolveProgressStorageKey } from '@/lib/progressStorage'
import { getCompletedCourses } from '@/lib/storage'

export type HomeCareer = {
  facultyId: string
  facultyName: string
  id: string
  code: string
  name: string
  extra: string
  href: string
  viewIds: string[]
}

export type HomeFaculty = {
  id: string
  name: string
  color: string
  careers: HomeCareer[]
}


const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/** Vista con mas materias marcadas de cada carrera (para "Seguir donde ibas"). */
function readProgress(faculties: HomeFaculty[]): Map<string, string> {
  const result = new Map<string, string>()
  for (const faculty of faculties) {
    for (const career of faculty.careers) {
      let best = { viewId: '', count: 0 }
      for (const viewId of career.viewIds) {
        try {
          const count = getCompletedCourses(resolveProgressStorageKey(faculty.id, career.id, viewId)).size
          if (count > best.count) best = { viewId, count }
        } catch {
          // Sin almacenamiento disponible: no hay avance que mostrar.
        }
      }
      if (best.count > 0) result.set(`${faculty.id}/${career.id}`, `/${faculty.id}/${career.id}/${best.viewId}`)
    }
  }
  return result
}

function subscribeStorage(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function CareerCard({ career, color, showFaculty, resumeHref }: {
  career: HomeCareer
  color: string
  showFaculty: boolean
  resumeHref?: string
}) {
  return (
    <Link className="m-tarjeta" href={resumeHref ?? career.href} style={bandStyle(color)}>
      <span className="m-cinta">{career.code}{career.extra && <small>{career.extra}</small>}</span>
      <span className="m-cuerpo">
        {career.name}
        {showFaculty && <small>{career.facultyName}</small>}
      </span>
      {resumeHref && <span className="m-seguir">Seguir donde ibas</span>}
    </Link>
  )
}

export default function HomeMalla({ faculties }: { faculties: HomeFaculty[] }) {
  const [query, setQuery] = useState('')
  // El avance vive en este navegador; en el servidor (y al hidratar) no hay avance.
  const progressJson = useSyncExternalStore(
    subscribeStorage,
    () => JSON.stringify([...readProgress(faculties)]),
    () => '[]',
  )
  const progress = useMemo(() => new Map<string, string>(JSON.parse(progressJson)), [progressJson])

  const filtered = useMemo(() => {
    const q = normalize(query)
    if (!q) return faculties
    return faculties
      .map(faculty => ({
        ...faculty,
        careers: faculty.careers.filter(career =>
          [career.name, career.code, faculty.name].some(text => normalize(text).includes(q)),
        ),
      }))
      .filter(faculty => faculty.careers.length > 0)
  }, [faculties, query])

  const large = filtered.filter(faculty => faculty.careers.length > 1)
  const single = filtered.filter(faculty => faculty.careers.length === 1)
  // Mientras se busca, una facultad grande puede quedar con una sola carrera: se mantiene en su fila.
  const singleFromSmall = query ? single.filter(f => faculties.find(o => o.id === f.id)!.careers.length === 1) : single
  const rows = query ? filtered.filter(f => !singleFromSmall.includes(f)) : large

  return (
    <main className="m-pagina">
      <div className="m-ventana">
        <header className="m-cab">
          <div className="m-marca">
            <b>PensuMovil</b>
            <span>Tu pensum, para planearlo a tu manera</span>
          </div>
          <div className="m-cab-derecha">
            <label className="m-busca">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Busca tu carrera o su código"
                aria-label="Buscar carrera"
              />
            </label>
            <ThemeToggle inline />
          </div>
        </header>

        <p className="m-intro">Escoge tu carrera para ver su pensum, marcar lo que ya viste y planear lo que te falta.</p>

        {rows.map(faculty => (
          <section className="m-fila" key={faculty.id} aria-label={faculty.name}>
            <div className="m-fac">
              <b>{faculty.name}</b>
              <span>{faculty.careers.length} {faculty.careers.length === 1 ? 'carrera' : 'carreras'}</span>
            </div>
            <div className="m-rejilla">
              {faculty.careers.map(career => (
                <CareerCard
                  key={career.id}
                  career={career}
                  color={faculty.color}
                  showFaculty={false}
                  resumeHref={progress.get(`${faculty.id}/${career.id}`)}
                />
              ))}
            </div>
          </section>
        ))}

        {singleFromSmall.length > 0 && (
          <section className="m-fila" aria-label="Más facultades">
            <div className="m-fac">
              <b>Más facultades</b>
              <span>Con una carrera cada una</span>
            </div>
            <div className="m-rejilla">
              {singleFromSmall.map(faculty => (
                <CareerCard
                  key={faculty.id}
                  career={faculty.careers[0]}
                  color={faculty.color}
                  showFaculty
                  resumeHref={progress.get(`${faculty.id}/${faculty.careers[0].id}`)}
                />
              ))}
            </div>
          </section>
        )}

        {filtered.length === 0 && (
          <p className="m-vacio">
            No encontramos «{query}». Revisa cómo lo escribiste o búscala por su código, como ECON o MEDI.
          </p>
        )}

        <footer className="m-firma">
          <p>
            {' '}{DISCLAIMER}
          </p>
          <p>
            ¿Encontraste un error en tu pensum? <a href={CONTACT_MAILTO}>Escríbeme</a> o propón el cambio desde el mapa.
          </p>
        </footer>
      </div>
    </main>
  )
}
