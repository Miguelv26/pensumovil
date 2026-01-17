"use client";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<string>("light");


  // Aplica el tema guardado en cada render
  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const current = saved === "dark" ? "dark" : "light";
    setTheme(current);
    if (current === "dark") {
      document.documentElement.classList.add("theme-dark");
    } else {
      document.documentElement.classList.remove("theme-dark");
    }
  });


  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    if (newTheme === "dark") {
      document.documentElement.classList.add("theme-dark");
    } else {
      document.documentElement.classList.remove("theme-dark");
    }
  };

  return (
    <button
      onClick={toggleTheme}
      className={`fixed top-4 right-4 z-50 rounded-full px-4 py-2 shadow transition
        ${theme === 'dark'
          ? 'bg-gray-800 text-gray-200 hover:bg-gray-700 border border-gray-700'
          : 'bg-gray-200 text-gray-800 hover:bg-gray-300 border border-gray-300'}`}
      aria-label="Cambiar tema"
      type="button"
      key={theme}
    >
      <span className="flex items-center gap-2">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {theme === "dark" ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.36 6.36-1.42-1.42M8.05 8.05 6.64 6.64m10.72 0-1.41 1.41M8.05 15.95 6.64 17.36" />
            </>
          ) : (
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          )}
        </svg>
        <span className="hidden sm:inline">{theme === "dark" ? "Claro" : "Oscuro"}</span>
      </span>
    </button>
  );
}
