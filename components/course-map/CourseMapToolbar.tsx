'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'framer-motion'
import type { CurriculumConfig } from '@/lib/types'
import type { CourseAccent } from '@/lib/courseAccents'
import { AREA_ACCENTS, formatAreaLabel, resolveAreaAccentKey, hexToRgba } from '@/lib/courseAccents'
import { useCurriculumEditsContext } from '@/lib/curriculumEditsContext'
import { useTheme } from '@/lib/themeContext'
import CourseSearch, { SearchIcon, type CourseSearchItem } from './CourseSearch'
import { CONTACT_MAILTO } from '@/lib/contact'

// ── Tipos ─────────────────────────────────────────────────────────────────────

export type CourseMapToolbarProps = {
  // Metadatos del pensum
  curriculumConfig?: CurriculumConfig
  reformStatusLabel: string
  onBack?: () => void
  careerLabel?: string
  viewLabel?: string
  // Otras versiones del pensum de la misma carrera (selector bajo el nombre).
  viewOptions?: ViewOption[]
  // Versiones de ingreso del mismo pensum (Calculo Diferencial / Precalculo).
  entryOptions?: ViewOption[]

  // Acciones de layout
  onFormat: () => void
  onResetLayout: () => void

  // Historial (se muestra en el panel lateral o en la hoja de progreso)
  onOpenHistory: () => void

  // Áreas
  isAreaApplicable: boolean
  showAreasPanel: boolean
  onToggleAreasPanel: () => void
  areaKeys: string[]
  areaSource: Record<string, CourseAccent>
  // Nombre legible (con mayusculas y tildes) y cantidad de cursos por clave de area.
  areaLabels?: Map<string, string>
  areaCourseCounts?: Map<string, number>
  selectedAreas: Set<string>
  onToggleArea: (area: string) => void
  onSelectAllAreas: () => void
  onClearAllAreas: () => void

  // Paneles externos
  hasTour: boolean
  onStartTour: () => void
  onOpenElectivasInfo: () => void

  // Exportar / compartir
  onExportPdf: () => void
  onGenerateShareLink: () => void

  // Limpiar
  onClearAll: () => void

  // Buscador de cursos (sin onSelectSearchResult no se muestra)
  searchEntries?: CourseSearchItem[]
  onSelectSearchResult?: (code: string) => void

  // Resumen del progreso: abre el detalle en el panel lateral o en la hoja de progreso
  completedCredits: number
  totalCredits: number
  requirementsSummary?: { metCount: number; totalCount: number; pendingLabels: string[] } | null
  onOpenProgress: () => void

  // Panel lateral (escritorio)
  isSidePanelOpen: boolean

  theme: 'dark' | 'light'
}

// ── Panel de áreas ────────────────────────────────────────────────────────────

function AreasPanel({
  areaKeys,
  areaSource,
  areaLabels,
  areaCourseCounts,
  selectedAreas,
  onToggleArea,
  onSelectAllAreas,
  onClearAllAreas,
  theme,
}: Pick<
  CourseMapToolbarProps,
  'areaKeys' | 'areaSource' | 'areaLabels' | 'areaCourseCounts' | 'selectedAreas' | 'onToggleArea' | 'onSelectAllAreas' | 'onClearAllAreas' | 'theme'
>) {
  const isDark = theme === 'dark'
  const activeCount = areaKeys.filter(a => selectedAreas.has(resolveAreaAccentKey(a))).length
  const linkBtn = `rounded-full px-2.5 py-1 text-xs font-semibold transition ${
    isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-200/70'
  }`

  return (
    <div className="m-areas mt-2 p-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Áreas</p>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Mostrando {activeCount} de {areaKeys.length}. Toca un área para ocultarla o mostrarla.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onSelectAllAreas} className={linkBtn}>Todas</button>
          <button type="button" onClick={onClearAllAreas} className={linkBtn}>Ninguna</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {areaKeys.map(a => {
          const key = resolveAreaAccentKey(a)
          const active = selectedAreas.has(key)
          const accent = (areaSource as Record<string, CourseAccent | undefined>)[key] ?? AREA_ACCENTS[key as keyof typeof AREA_ACCENTS]
          const color = accent?.border ?? '#94a3b8'
          const count = areaCourseCounts?.get(key)
          const label = formatAreaLabel(a, areaLabels)

          return (
            <button
              key={a}
              type="button"
              onClick={() => onToggleArea(a)}
              aria-pressed={active}
              title={active ? `Ocultar ${label}` : `Mostrar ${label}`}
              className={`group inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-2.5 text-[13px] leading-none transition hover:-translate-y-px hover:shadow-sm ${
                active ? 'font-semibold shadow-sm' : 'font-medium'
              }`}
              style={{
                borderColor: active ? color : (isDark ? 'rgb(51, 65, 85)' : 'rgb(226, 232, 240)'),
                background: active
                  ? (isDark ? hexToRgba(color, 0.18) : (accent?.bg ?? hexToRgba(color, 0.12)))
                  : (isDark ? 'transparent' : 'rgb(248, 250, 252)'),
                color: active
                  ? (isDark ? '#f1f5f9' : (accent?.text ?? '#0f172a'))
                  : (isDark ? 'rgb(148, 163, 184)' : 'rgb(100, 116, 139)'),
              }}
            >
              {/* Punto relleno con check si el area esta visible; aro vacio si esta oculta. */}
              <span
                className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2"
                style={{ borderColor: color, background: active ? color : 'transparent' }}
                aria-hidden="true"
              >
                {active && (
                  <svg className="h-2.5 w-2.5 text-white" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </span>
              <span>{label}</span>
              {typeof count === 'number' && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums"
                  style={{
                    background: active ? hexToRgba(color, isDark ? 0.35 : 0.18) : (isDark ? 'rgb(30, 41, 59)' : 'rgb(226, 232, 240)'),
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Menú "Más" (escritorio) ───────────────────────────────────────────────────

type MoreMenuItem = {
  key: string
  label: string
  icon: string
  onSelect: () => void
  title?: string
  dataTour?: string
  destructive?: boolean
  separatorBefore?: boolean
}

function focusMenuItem(menu: HTMLElement | null, index: number) {
  const items = menu?.querySelectorAll<HTMLElement>('[role="menuitem"]')
  if (!items || items.length === 0) return
  items[(index + items.length) % items.length].focus()
}

// Menú desplegable con el patrón "menu button" de WAI-ARIA: flechas, Inicio/Fin, Escape cierra y
// devuelve el foco al botón, Tab o un clic afuera lo cierran sin robar el foco.
function MoreMenu({
  items,
  triggerClassName,
  theme,
}: {
  items: MoreMenuItem[]
  triggerClassName: string
  theme: 'dark' | 'light'
}) {
  const isDark = theme === 'dark'
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const initialFocus = useRef<'first' | 'last'>('first')
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    focusMenuItem(menuRef.current, initialFocus.current === 'first' ? 0 : -1)
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openMenu = (focus: 'first' | 'last') => {
    initialFocus.current = focus
    setOpen(true)
  }

  const closeAndRestoreFocus = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); openMenu('first') }
    if (e.key === 'ArrowUp') { e.preventDefault(); openMenu('last') }
  }

  const onMenuKeyDown = (e: KeyboardEvent) => {
    const menuItems = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const current = menuItems.indexOf(document.activeElement as HTMLElement)
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); focusMenuItem(menuRef.current, current + 1); break
      case 'ArrowUp':   e.preventDefault(); focusMenuItem(menuRef.current, current - 1); break
      case 'Home':      e.preventDefault(); focusMenuItem(menuRef.current, 0); break
      case 'End':       e.preventDefault(); focusMenuItem(menuRef.current, -1); break
      case 'Escape':    e.preventDefault(); e.stopPropagation(); closeAndRestoreFocus(); break
      case 'Tab':       setOpen(false); break
    }
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu('first'))}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-tour="tour-more-menu"
        title="Más opciones"
        aria-label="Más opciones"
        className={triggerClassName}
      >
        ⋯
      </button>

      {open && (
        <motion.div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Más opciones"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.12 }}
          onKeyDown={onMenuKeyDown}
          className="m-menu absolute right-0 top-full z-40 mt-1.5 w-64 p-1.5"
        >
          {items.map(item => (
            <div key={item.key}>
              {(item.destructive || item.separatorBefore) && (
                <div role="separator" className="my-1.5 h-px" style={{ background: 'var(--m-linea)' }} />
              )}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                title={item.title}
                data-tour={item.dataTour}
                onClick={() => { closeAndRestoreFocus(); item.onSelect() }}
                className={`m-menu-item ${item.destructive ? 'peligro' : ''}`}
              >
                {item.icon && (
                  <span className={`w-4 text-center ${item.destructive ? '' : (isDark ? 'text-slate-400' : 'text-slate-500')}`} aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                {item.label}
              </button>
            </div>
          ))}
        </motion.div>
      )}
    </div>
  )
}

// ── Selector de version del pensum ────────────────────────────────────────────

export type ViewOption = {
  id: string
  label: string
  href: string
}

const entryOfLabel = (label: string): 'pre' | 'calc' | null =>
  /ingreso con prec[aá]lculo/i.test(label) ? 'pre' : /ingreso con (c[aá]lculo|diferencial)/i.test(label) ? 'calc' : null
const withoutEntry = (label: string) => label.replace(/\s*\(Ingreso con [^)]*\)/i, '').trim()

// Enlaces normales (no el router de Next): el sitio es estatico y asi el selector funciona igual
// fuera del App Router (por ejemplo en las pruebas).
function ViewSwitcher({
  viewLabel,
  currentViewId,
  options,
  entryOptions = [],
  theme,
}: {
  viewLabel: string
  currentViewId?: string
  options: ViewOption[]
  entryOptions?: ViewOption[]
  theme: 'dark' | 'light'
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  // Versiones con las mismas matematicas que la actual (la otra variante se elige arriba).
  const currentLabel = options.find(option => option.id === currentViewId)?.label ?? ''
  const currentEntry = entryOfLabel(currentLabel)
  const versions = options.filter(option => {
    const entry = entryOfLabel(option.label)
    return !entry || !currentEntry || entry === currentEntry
  })

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (options.length < 2 && entryOptions.length < 2) {
    return <p className="m-version-boton" data-tour="tour-version" title={viewLabel}>{viewLabel}</p>
  }

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        title="Cambiar de versión del pensum"
        data-tour="tour-version"
        className="m-version-boton"
      >
        <span className="truncate">{viewLabel}</span>
        <svg className={`h-3.5 w-3.5 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </button>
      {open && (
        <ul
          id={listId}
          className="m-menu absolute left-0 top-full z-50 mt-1.5 max-h-[60vh] w-80 overflow-y-auto p-1"
        >
          {entryOptions.length > 1 && (
            <li className="px-2.5 pb-1 pt-1.5 text-[12px] font-bold" style={{ color: 'var(--m-suave)' }}>¿Con qué matemáticas empezaste?</li>
          )}
          {entryOptions.length > 1 && entryOptions.map(option => (
            <li key={`entry-${option.id}`}>
              <a href={option.href} aria-current={option.id === currentViewId ? 'page' : undefined} className={`m-menu-item ${option.id === currentViewId ? 'actual' : ''}`}>
                <span>{option.label}</span>
                {option.id === currentViewId && <span aria-hidden="true">✓</span>}
              </a>
            </li>
          ))}
          {entryOptions.length > 1 && (
            <li className="px-2.5 pb-1 pt-2.5 text-[12px] font-bold" style={{ color: 'var(--m-suave)' }}>Versión del pensum</li>
          )}
          {versions.map(option => {
            const current = option.id === currentViewId
            return (
              <li key={option.id}>
                <a
                  href={option.href}
                  aria-current={current ? 'page' : undefined}
                  className={`m-menu-item ${current ? 'actual' : ''}`}
                >
                  <span>{withoutEntry(option.label)}</span>
                  {current && <span aria-hidden="true">✓</span>}
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

/**
 * Barra superior del mapa: una sola fila en escritorio (volver, carrera y version, buscador,
 * resumen del progreso y herramientas) y un encabezado compacto con chips en celular. Los
 * detalles del progreso y el historial viven en el panel lateral (o en una hoja en pantallas
 * angostas); esta barra solo los abre.
 */
export default function CourseMapToolbar({
  curriculumConfig,
  reformStatusLabel,
  onBack,
  careerLabel,
  viewLabel,
  viewOptions = [],
  entryOptions = [],
  onFormat,
  onResetLayout,
  onOpenHistory,
  isAreaApplicable,
  showAreasPanel,
  onToggleAreasPanel,
  areaKeys,
  areaSource,
  areaLabels,
  areaCourseCounts,
  selectedAreas,
  onToggleArea,
  onSelectAllAreas,
  onClearAllAreas,
  hasTour,
  onStartTour,
  onOpenElectivasInfo,
  onExportPdf,
  onGenerateShareLink,
  onClearAll,
  searchEntries = [],
  onSelectSearchResult,
  completedCredits,
  totalCredits,
  requirementsSummary,
  onOpenProgress,
  isSidePanelOpen,
  theme,
}: Readonly<CourseMapToolbarProps>) {
  const isDark = theme === 'dark'
  const [showMoreSheet, setShowMoreSheet] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const mobileSearchTriggerRef = useRef<HTMLButtonElement>(null)
  const { toggleTheme } = useTheme()
  const editsContext = useCurriculumEditsContext()
  const isEditing = editsContext?.isEditing ?? false
  const toggleEditing = () => editsContext?.setEditing(!isEditing)
  // "Ingeniería de Sistemas (ISIS)" -> "Ingeniería de Sistemas": el codigo ya esta en cada materia.
  const careerTitle = (careerLabel ?? 'Pensum').replace(/\s*\([A-Z]{3,5}\)\s*$/, '')
  const resolvedViewLabel = viewLabel ?? `Vista ${curriculumConfig?.viewId ?? 'principal'}`
  // "Pensum DISC Antiguo (antes de 2025-2), con Cálculo Diferencial": la version y con que matematicas.
  const currentEntry = entryOptions.find(option => option.id === curriculumConfig?.viewId)
  const versionLabel = `${resolvedViewLabel.replace(/\s*\(Ingreso con [^)]*\)/i, '')}${currentEntry && entryOptions.length > 1 ? `, con ${currentEntry.label}` : ''}`

  // Las mismas acciones en el menu ⋯ (escritorio) y en la hoja "Más" (celular).
  const menuItems: MoreMenuItem[] = [
    ...(isAreaApplicable ? [{ key: 'areas', icon: '', label: showAreasPanel ? 'Ocultar el filtro de áreas' : 'Filtrar por áreas', onSelect: onToggleAreasPanel }] : []),
    ...(editsContext ? [{ key: 'edit', icon: '', label: isEditing ? 'Terminar de editar' : 'Editar mi pensum', onSelect: toggleEditing, title: 'Corrige tu propia versión del pensum: prerrequisitos, créditos, cursos nuevos' }] : []),
    { key: 'pdf', icon: '', label: 'Descargar PDF', onSelect: onExportPdf, title: 'Exporta tu plan como PDF para imprimir o guardar' },
    { key: 'format', icon: '', label: 'Ordenar automáticamente', onSelect: onFormat, separatorBefore: true },
    { key: 'reset', icon: '', label: 'Volver al orden original', onSelect: onResetLayout },
    { key: 'history', icon: '', label: 'Historial de cambios', onSelect: onOpenHistory },
    { key: 'info', icon: '', label: 'Cómo funcionan las electivas', onSelect: onOpenElectivasInfo, dataTour: 'tour-electivas-info', separatorBefore: true },
    ...(hasTour ? [{ key: 'tour', icon: '', label: 'Tutorial', onSelect: onStartTour, dataTour: 'tour-trigger' }] : []),
    { key: 'theme', icon: '', label: isDark ? 'Tema claro' : 'Tema oscuro', onSelect: toggleTheme },
    { key: 'feedback', icon: '', label: 'Dudas y sugerencias', onSelect: () => window.open(CONTACT_MAILTO, '_blank') },
    { key: 'clear', icon: '', label: 'Desmarcar todas las materias', onSelect: onClearAll, destructive: true, title: 'Desmarca todos los cursos aprobados' },
  ]

  return (
    <header className="relative z-30 flex-shrink-0">

      {/* ── Celular: volver + titulo + buscar + menu, y debajo los chips del progreso ── */}
      <div className="m-barra-cel sm:hidden">
        <div className="m-barra-cel-fila">
          {onBack && (
            <button onClick={onBack} data-tour="tour-change-plan" title="Volver a las versiones del pensum" aria-label="Volver a las versiones del pensum" className="m-barra-icono">
              ←
            </button>
          )}
          <div className="m-barra-titulo">
            <h2>{careerTitle}</h2>
            <ViewSwitcher viewLabel={versionLabel} currentViewId={curriculumConfig?.viewId} options={viewOptions} entryOptions={entryOptions} theme={theme} />
          </div>
          {onSelectSearchResult && (
            <button
              ref={mobileSearchTriggerRef}
              type="button"
              onClick={() => setMobileSearchOpen(open => !open)}
              aria-expanded={mobileSearchOpen}
              aria-label={mobileSearchOpen ? 'Cerrar buscador de cursos' : 'Buscar curso'}
              title="Buscar curso"
              className="m-barra-icono"
            >
              <SearchIcon className="h-[18px] w-[18px]" />
            </button>
          )}
          <button onClick={() => setShowMoreSheet(true)} data-tour="tour-mobile-menu" title="Más opciones" aria-label="Más opciones" className="m-barra-icono">
            ⋯
          </button>
        </div>

        {onSelectSearchResult && mobileSearchOpen && (
          <div className="m-menu mx-3 mb-2 p-1.5">
            <CourseSearch
              variant="panel"
              entries={searchEntries}
              theme={theme}
              onSelect={code => { setMobileSearchOpen(false); onSelectSearchResult(code) }}
              onDismiss={() => { setMobileSearchOpen(false); mobileSearchTriggerRef.current?.focus() }}
            />
          </div>
        )}

        <div className="m-chips" data-tour="tour-progress">
          <button type="button" onClick={onOpenProgress} className="m-chip" title="Ver tu progreso">
            <b>{completedCredits}</b> de {totalCredits} cr
          </button>
          {requirementsSummary && requirementsSummary.totalCount > 0 && (
            <button type="button" onClick={onOpenProgress} className="m-chip" title="Requisitos de grado">
              Requisitos {requirementsSummary.metCount} de {requirementsSummary.totalCount}
            </button>
          )}
          <button type="button" onClick={onGenerateShareLink} className="m-chip">Compartir</button>
        </div>
      </div>

      {/* ── Escritorio y tableta: volver, carrera y version, buscador, creditos, Compartir y ⋯ ── */}
      <div className="m-barra hidden sm:flex">
        {onBack && (
          <button
            onClick={onBack}
            data-tour="tour-change-plan"
            title="Volver a las versiones del pensum"
            aria-label="Volver a las versiones del pensum"
            className="m-barra-icono"
          >
            ←
          </button>
        )}

        <div className="m-barra-titulo" title={reformStatusLabel}>
          <h2>{careerTitle}</h2>
          <ViewSwitcher
            viewLabel={versionLabel}
            currentViewId={curriculumConfig?.viewId}
            options={viewOptions}
            entryOptions={entryOptions}
            theme={theme}
          />
        </div>

        {onSelectSearchResult && (
          <CourseSearch
            entries={searchEntries}
            onSelect={onSelectSearchResult}
            theme={theme}
            className="m-barra-busca"
          />
        )}

        <div className="m-barra-derecha">
          <button
            type="button"
            onClick={onOpenProgress}
            data-tour="tour-progress"
            title={requirementsSummary && requirementsSummary.totalCount > 0
              ? `Tu progreso. Requisitos de grado: ${requirementsSummary.metCount} de ${requirementsSummary.totalCount}`
              : 'Tu progreso'}
            aria-pressed={isSidePanelOpen}
            className="m-creditos"
          >
            <b>{completedCredits}</b> de {totalCredits} créditos
          </button>

          <button
            type="button"
            onClick={onGenerateShareLink}
            data-tour="tour-share"
            title="Genera un enlace con tu progreso: guárdalo o compártelo para no perderlo"
            className="m-boton"
          >
            Compartir
          </button>

          <MoreMenu theme={theme} triggerClassName="m-barra-icono" items={menuItems} />
        </div>
      </div>

      {/* Filtro de areas: franja bajo la barra */}
      {showAreasPanel && (
        <div className="px-3 pb-2">
          <AreasPanel
            areaKeys={areaKeys}
            areaSource={areaSource}
            areaLabels={areaLabels}
            areaCourseCounts={areaCourseCounts}
            selectedAreas={selectedAreas}
            onToggleArea={onToggleArea}
            onSelectAllAreas={onSelectAllAreas}
            onClearAllAreas={onClearAllAreas}
            theme={theme}
          />
        </div>
      )}

      {/* Sheet movil "Mas": agrupa las acciones secundarias fuera de la barra primaria.
          Sin AnimatePresence a proposito: con un hijo directo que no es el propio
          componente motion, el exit no siempre dispara el desmontaje y el backdrop
          fixed queda bloqueando toda la pantalla. Solo se anima la entrada. */}
      {showMoreSheet && (
          <div className="sm:hidden">
            <div className="fixed inset-0 z-50 bg-black/30" onClick={() => setShowMoreSheet(false)} />
            <motion.div
              role="dialog"
              aria-label="Más opciones"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="m-hoja fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto p-3 pb-[calc(env(safe-area-inset-bottom)+12px)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="m-agarre" />
              <div className="mb-1 flex items-center justify-between px-1">
                <strong className="text-[15px]">Más opciones</strong>
                <button onClick={() => setShowMoreSheet(false)} className="m-barra-icono" aria-label="Cerrar">×</button>
              </div>
              {menuItems.map(item => (
                <div key={item.key}>
                  {(item.destructive || item.separatorBefore) && <div role="separator" className="my-1.5 h-px" style={{ background: 'var(--m-linea)' }} />}
                  <button
                    type="button"
                    data-tour={item.dataTour}
                    title={item.title}
                    onClick={() => { setShowMoreSheet(false); item.onSelect() }}
                    className={`m-menu-item min-h-[44px] ${item.destructive ? 'peligro' : ''}`}
                  >
                    {item.label}
                  </button>
                </div>
              ))}
            </motion.div>
          </div>
      )}
    </header>
  )
}
