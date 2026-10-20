"use client";
import { useEffect, useRef, useState } from "react";

import { useTheme } from "../lib/themeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [hideInPensum, setHideInPensum] = useState(false);
  const [dynamicRight, setDynamicRight] = useState<number | null>(null);

  useEffect(() => {
    const COLLISION_MARGIN = 8;

    const intersects = (a: DOMRect, b: DOMRect) => {
      return (
        a.left - COLLISION_MARGIN < b.right &&
        a.right + COLLISION_MARGIN > b.left &&
        a.top - COLLISION_MARGIN < b.bottom &&
        a.bottom + COLLISION_MARGIN > b.top
      );
    };

    const updateVisibility = () => {
      const button = buttonRef.current;
      if (!button) {
        setHideInPensum(false);
        setDynamicRight(null);
        return;
      }

      const isPlannerView = Boolean(document.querySelector('.semester-card, .course-node'));
      if (!isPlannerView) {
        setHideInPensum(false);
        setDynamicRight(null);
        return;
      }

      // En celular el mapa tiene su propio encabezado con menu "Mas" (que incluye el cambio de
      // tema): el boton flotante se superponia a ese menu.
      if (window.innerWidth < 640) {
        setHideInPensum(true);
        setDynamicRight(null);
        return;
      }

      // Verificar si el panel de detalle esta abierto (visible) y mover el toggle a su izquierda
      const detailPanel = document.querySelector('[data-course-detail-panel="true"]') as HTMLElement | null;
      const isPanelVisible = detailPanel && window.getComputedStyle(detailPanel).display !== 'none' && window.innerWidth >= 1024;
      
      if (isPanelVisible && detailPanel) {
        const panelRect = detailPanel.getBoundingClientRect();
        // Mover el boton a la izquierda del panel con un margen
        const offset = Math.max(16, Math.round(window.innerWidth - panelRect.left + 12));
        setDynamicRight(offset);
      } else {
        setDynamicRight(null);
      }

      const buttonRect = button.getBoundingClientRect();
      // Revisar colision solo con elementos del pensum, NO con el boton de cierre del panel de detalle
      const protectedElements = Array.from(
        document.querySelectorAll('.semester-card, .course-node')
      ) as HTMLElement[];

      if (protectedElements.length === 0) {
        setHideInPensum(false);
        return;
      }

      const isColliding = protectedElements.some((el) => intersects(buttonRect, el.getBoundingClientRect()));
      setHideInPensum(isColliding);
    };

    const scheduleUpdate = () => {
      requestAnimationFrame(updateVisibility);
    };

    scheduleUpdate();
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(document.body);
    const protectedElements = Array.from(
      document.querySelectorAll('.semester-card, .course-node')
    ) as HTMLElement[];
    protectedElements.forEach((el) => resizeObserver.observe(el));
    const detailPanel = document.querySelector('[data-course-detail-panel="true"]') as HTMLElement | null;
    if (detailPanel) resizeObserver.observe(detailPanel);

    const mutationObserver = new MutationObserver(scheduleUpdate);
    mutationObserver.observe(document.body, { childList: true, subtree: true, attributes: true });

    return () => {
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return (
    <button
      ref={buttonRef}
      onClick={toggleTheme}
      className={`print:hidden fixed top-4 right-3 sm:right-4 z-50 h-10 w-10 items-center justify-center rounded-full border transition-all duration-200 ${hideInPensum ? 'inline-flex opacity-0 pointer-events-none scale-95' : 'inline-flex opacity-100 scale-100'}
        ${theme === 'dark'
          ? 'border-slate-700 bg-slate-900/90 text-slate-100 shadow-[0_6px_18px_rgba(2,6,23,0.45)] hover:bg-slate-800'
          : 'border-slate-300 bg-white text-slate-700 shadow-[0_6px_14px_rgba(15,23,42,0.14)] hover:bg-slate-100'}
        focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 ${theme === 'dark' ? 'focus:ring-offset-slate-950' : 'focus:ring-offset-white'}`}
      style={dynamicRight !== null ? { right: `${dynamicRight}px` } : undefined}
      aria-label="Cambiar tema"
      title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
      type="button"
      key={theme}
    >
      {theme === "dark" ? (
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.36 6.36-1.42-1.42M8.05 8.05 6.64 6.64m10.72 0-1.41 1.41M8.05 15.95 6.64 17.36" />
        </svg>
      ) : (
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}
