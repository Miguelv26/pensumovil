'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { searchCourses, type CourseSearchEntry } from '@/lib/courseSearch'

export type CourseSearchItem = CourseSearchEntry & {
  semesterLabel?: string
  completed?: boolean
}

type CourseSearchProps = {
  entries: CourseSearchItem[]
  onSelect: (code: string) => void
  theme: 'dark' | 'light'
  // 'field' (escritorio): campo siempre visible con la lista flotante debajo; se enfoca con "/" o
  // Ctrl/⌘+K y Escape lo limpia. 'panel' (encabezado de celular): va dentro de un panel que se abre
  // y cierra, con la lista debajo del input; Escape llama a onDismiss.
  variant?: 'field' | 'panel'
  onDismiss?: () => void
  className?: string
}

const MAX_RESULTS = 8

export function SearchIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function highlightRanges(text: string, ranges: Array<[number, number]>, markClass: string): ReactNode {
  if (ranges.length === 0) return text
  const parts: ReactNode[] = []
  let cursor = 0
  for (const [start, end] of ranges) {
    if (start > cursor) parts.push(text.slice(cursor, start))
    parts.push(<mark key={start} className={markClass}>{text.slice(start, end)}</mark>)
    cursor = end
  }
  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts
}

/**
 * Buscador de cursos del mapa con el patron "combobox con lista" de WAI-ARIA: muestra resultados
 * mientras se escribe, las flechas mueven la opcion activa (el foco se queda en el input y la
 * opcion se anuncia con aria-activedescendant) y Enter elige. El filtrado vive en
 * lib/courseSearch.ts.
 */
export default function CourseSearch({ entries, onSelect, theme, variant = 'field', onDismiss, className = '' }: Readonly<CourseSearchProps>) {
  const isDark = theme === 'dark'
  const isField = variant === 'field'
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  // En el campo de escritorio la lista se cierra al salir del input; en el panel siempre se ve.
  const [listOpen, setListOpen] = useState(!isField)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const optionId = (index: number) => `${listId}-option-${index}`

  const matches = useMemo(() => searchCourses(entries, query), [entries, query])
  const visible = matches.slice(0, MAX_RESULTS)
  const hasQuery = query.trim().length > 0
  const showResults = listOpen && hasQuery
  const isExpanded = showResults && visible.length > 0
  const active = Math.min(activeIndex, visible.length - 1)

  // Con flechas, la opcion activa no debe quedar fuera de la lista con scroll (en celular es corta).
  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, listId])

  // Atajos del campo de escritorio: "/" (si no se esta escribiendo en otro campo) y Ctrl/⌘+K.
  useEffect(() => {
    if (!isField) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      const input = inputRef.current
      if (e.defaultPrevented || !input || input.getClientRects().length === 0) return
      const isTyping = e.target instanceof HTMLElement && Boolean(e.target.closest('input, textarea, select, [contenteditable="true"]'))
      const isSlash = e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey
      const isCtrlK = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k'
      if (!isSlash && !isCtrlK) return
      e.preventDefault()
      input.focus()
      input.select()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isField])

  const choose = (code: string) => {
    setQuery('')
    onSelect(code)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        if (!isExpanded) {
          if (hasQuery) setListOpen(true)
          return
        }
        e.preventDefault()
        setActiveIndex((active + 1) % visible.length)
        break
      case 'ArrowUp':
        if (!isExpanded) return
        e.preventDefault()
        setActiveIndex((active - 1 + visible.length) % visible.length)
        break
      case 'Enter':
        if (!isExpanded) return
        e.preventDefault()
        choose(visible[active].entry.code)
        break
      case 'Escape':
        if (isField && !hasQuery) return
        e.preventDefault()
        e.stopPropagation()
        if (isField) setQuery('')
        else onDismiss?.()
        break
    }
  }

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'
  const markClass = `rounded-[3px] font-bold ${isDark ? 'bg-sky-400/25 text-sky-100' : 'bg-sky-100 text-sky-900'}`
  const statusText = !hasQuery
    ? ''
    : matches.length === 0
      ? 'Ningún curso coincide con la búsqueda'
      : `${matches.length} ${matches.length === 1 ? 'curso encontrado' : 'cursos encontrados'}`

  const results = (
    <>
      {isExpanded && (
        <ul id={listId} role="listbox" aria-label="Cursos encontrados" className="max-h-[min(22rem,50svh)] overflow-y-auto">
          {visible.map(({ entry, nameRanges, matchedAlias }, index) => {
            const isActive = index === active
            return (
              <li
                key={entry.code}
                id={optionId(index)}
                role="option"
                aria-selected={isActive}
                onMouseDown={e => e.preventDefault()}
                onMouseMove={() => { if (!isActive) setActiveIndex(index) }}
                onClick={() => choose(entry.code)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 ${
                  isActive ? (isDark ? 'bg-slate-800' : 'bg-sky-50') : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium leading-tight">
                    {highlightRanges(entry.name, nameRanges, markClass)}
                  </p>
                  <p className={`mt-0.5 truncate text-[11px] leading-tight ${mutedText}`}>
                    <span className={`font-mono ${nameRanges.length === 0 ? (isDark ? 'font-bold text-sky-200' : 'font-bold text-sky-800') : ''}`}>
                      {entry.code}
                    </span>
                    {matchedAlias && <> · equivale a {matchedAlias}</>}
                    {entry.semesterLabel && <> · {entry.semesterLabel}</>}
                  </p>
                </div>
                {entry.completed && (
                  <span className={`flex-shrink-0 text-xs font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} title="Completada">
                    ✓<span className="sr-only"> completada</span>
                  </span>
                )}
                {isActive && (
                  <span className={`hidden flex-shrink-0 text-[11px] sm:inline ${mutedText}`} aria-hidden="true">↵</span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {showResults && matches.length === 0 && (
        <p className={`px-2.5 py-2 text-xs ${mutedText}`}>
          Ningún curso coincide. Prueba con otra parte del nombre o del código.
        </p>
      )}

      {!isField && !hasQuery && (
        <p className={`px-2.5 pb-1 pt-2 text-xs ${mutedText}`}>
          Escribe un código{entries[0] ? ` (p. ej. ${entries[0].code})` : ''} o parte del nombre.
        </p>
      )}

      {showResults && matches.length > MAX_RESULTS && (
        <p className={`px-2.5 pb-1 pt-1.5 text-[11px] ${mutedText}`}>
          {matches.length - MAX_RESULTS} más. Sigue escribiendo para afinar.
        </p>
      )}
    </>
  )

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <SearchIcon className={`pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedText}`} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => { setQuery(e.target.value); setActiveIndex(0); setListOpen(true) }}
          onKeyDown={onKeyDown}
          onFocus={() => setListOpen(true)}
          onBlur={() => { if (isField) setListOpen(false) }}
          autoFocus={!isField}
          role="combobox"
          aria-label="Buscar curso por código o nombre"
          aria-autocomplete="list"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? listId : undefined}
          aria-activedescendant={isExpanded ? optionId(active) : undefined}
          aria-keyshortcuts={isField ? '/ Control+K' : undefined}
          placeholder={isField ? 'Buscar curso' : 'Código o nombre del curso'}
          title={isField ? 'Buscar un curso por código o nombre (atajo: / o Ctrl+K)' : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          className={`peer w-full border pl-8 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 ${
            isField ? 'h-8 rounded-full pr-8 text-[13px]' : 'h-10 rounded-lg pr-2.5 text-base sm:h-9 sm:text-sm'
          } ${
            isDark
              ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-400'
              : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-500'
          }`}
        />
        {isField && !query && (
          <kbd
            className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border px-1.5 font-mono text-[11px] leading-4 peer-focus:hidden ${
              isDark ? 'border-slate-600 text-slate-400' : 'border-slate-300 text-slate-500'
            }`}
            aria-hidden="true"
          >
            /
          </kbd>
        )}
      </div>

      <p role="status" className="sr-only">{statusText}</p>

      {isField ? (
        showResults && (
          <div
            className={`absolute left-0 top-full z-40 mt-1.5 w-full min-w-[18rem] rounded-xl border p-1.5 shadow-lg ${
              isDark ? 'border-slate-700 bg-slate-900 text-slate-100 shadow-black/40' : 'border-slate-200 bg-white text-slate-800 shadow-slate-900/10'
            }`}
          >
            {results}
          </div>
        )
      ) : (
        <div className="mt-1.5">{results}</div>
      )}
    </div>
  )
}
