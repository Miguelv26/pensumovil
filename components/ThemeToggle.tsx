"use client";
import { useTheme } from "../lib/themeContext";

/**
 * Boton flotante de tema para las paginas de seleccion (facultad, carrera, version). En el mapa
 * de cursos se oculta por CSS (`.theme-toggle-floating` en globals.css): ahi el tema se cambia
 * desde el encabezado (escritorio) o el menu "⋮" (celular), para no tapar el panel de detalle.
 */
export default function ThemeToggle({ inline = false }: { inline?: boolean } = {}) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={inline ? 'm-icono' : `theme-toggle-floating print:hidden fixed top-4 right-3 sm:right-4 z-50 inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-200
        ${theme === 'dark'
          ? 'border-slate-700 bg-slate-900/90 text-slate-100 shadow-[0_6px_18px_rgba(2,6,23,0.45)] hover:bg-slate-800'
          : 'border-slate-300 bg-white text-slate-700 shadow-[0_6px_14px_rgba(15,23,42,0.14)] hover:bg-slate-100'}
        focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 ${theme === 'dark' ? 'focus:ring-offset-slate-950' : 'focus:ring-offset-white'}`}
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
