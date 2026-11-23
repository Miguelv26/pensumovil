'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

export type SemesterMenuItem = {
  key: string
  label: string
  onSelect: () => void
  destructive?: boolean
}

function focusItem(menu: HTMLElement | null, index: number) {
  const items = menu?.querySelectorAll<HTMLElement>('[role="menuitem"]')
  if (!items || items.length === 0) return
  items[(index + items.length) % items.length].focus()
}

/**
 * Menu ⋮ de un semestre (intersemestral, mover, eliminar). Patron "menu button" de WAI-ARIA:
 * flechas, Inicio/Fin, Escape cierra y devuelve el foco; un clic afuera lo cierra.
 */
export default function SemesterMenu({
  items,
  semesterLabel,
  theme,
  buttonClassName = '',
}: {
  items: SemesterMenuItem[]
  semesterLabel: string
  theme: 'light' | 'dark'
  buttonClassName?: string
}) {
  const isDark = theme === 'dark'
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    focusItem(menuRef.current, 0)
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  if (items.length === 0) return null

  const close = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const menuItems = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const current = menuItems.indexOf(document.activeElement as HTMLElement)
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); focusItem(menuRef.current, current + 1); break
      case 'ArrowUp': event.preventDefault(); focusItem(menuRef.current, current - 1); break
      case 'Home': event.preventDefault(); focusItem(menuRef.current, 0); break
      case 'End': event.preventDefault(); focusItem(menuRef.current, -1); break
      case 'Escape': event.preventDefault(); event.stopPropagation(); close(); break
      case 'Tab': setOpen(false); break
    }
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={(event) => { event.stopPropagation(); setOpen(value => !value) }}
        onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true) } }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Opciones de ${semesterLabel}`}
        title={`Opciones de ${semesterLabel}`}
        className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
          isDark ? 'text-slate-300 hover:bg-slate-700/70' : 'text-slate-500 hover:bg-slate-200/80'
        } ${open ? (isDark ? 'bg-slate-700/70' : 'bg-slate-200/80') : ''} ${buttonClassName}`}
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="4" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="10" cy="16" r="1.6" />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={`Opciones de ${semesterLabel}`}
          onKeyDown={onMenuKeyDown}
          className={`absolute right-0 top-full z-50 mt-1 w-56 rounded-xl border p-1 shadow-lg ${
            isDark ? 'border-slate-700 bg-slate-900 text-slate-100 shadow-black/40' : 'border-slate-200 bg-white text-slate-800 shadow-slate-900/10'
          }`}
        >
          {items.map(item => (
            <div key={item.key}>
              {item.destructive && <div role="separator" className={`my-1 h-px ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`} />}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={(event) => { event.stopPropagation(); close(); item.onSelect() }}
                className={`flex w-full items-center rounded-lg px-2.5 py-2 text-left text-[13px] font-medium outline-none transition ${
                  item.destructive
                    ? (isDark ? 'text-rose-300! hover:bg-rose-950/60 focus:bg-rose-950/60' : 'text-rose-700 hover:bg-rose-50 focus:bg-rose-50')
                    : (isDark ? 'hover:bg-slate-800 focus:bg-slate-800' : 'hover:bg-slate-100 focus:bg-slate-100')
                }`}
              >
                {item.label}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Opciones del menu de un semestre, comunes a escritorio y celular. */
export function buildSemesterMenuItems({
  semester,
  isCustom,
  isIntersemestral,
  onToggleIntersemestral,
  onMoveLeft,
  onMoveRight,
  onRemoveSemester,
}: {
  semester: number
  isCustom?: boolean
  isIntersemestral?: boolean
  onToggleIntersemestral?: (semester: number) => void
  onMoveLeft?: (semester: number) => void
  onMoveRight?: (semester: number) => void
  onRemoveSemester?: (semester: number) => void
}): SemesterMenuItem[] {
  const items: SemesterMenuItem[] = []
  if (onToggleIntersemestral) {
    items.push({
      key: 'intersemestral',
      label: isIntersemestral ? 'Quitar intersemestral' : 'Marcar como intersemestral',
      onSelect: () => onToggleIntersemestral(semester),
    })
  }
  if (isCustom && onMoveLeft) items.push({ key: 'left', label: 'Mover a la izquierda', onSelect: () => onMoveLeft(semester) })
  if (isCustom && onMoveRight) items.push({ key: 'right', label: 'Mover a la derecha', onSelect: () => onMoveRight(semester) })
  if (isCustom && onRemoveSemester) items.push({ key: 'remove', label: 'Eliminar semestre', onSelect: () => onRemoveSemester(semester), destructive: true })
  return items
}
