"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { useTheme } from "../lib/themeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [hideInPensum, setHideInPensum] = useState(false);

  // Pensum view pages follow /{faculty}/{career}/{view}
  const isPensumView = /^\/[^/]+\/[^/]+\/[^/]+\/?$/.test(pathname);

  useEffect(() => {
    if (!isPensumView) {
      setHideInPensum(false);
      return;
    }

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
        return;
      }

      const buttonRect = button.getBoundingClientRect();
      const protectedElements = Array.from(
        document.querySelectorAll('.top-bar, .semester-card, .course-node')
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
      document.querySelectorAll('.top-bar, .semester-card, .course-node')
    ) as HTMLElement[];
    protectedElements.forEach((el) => resizeObserver.observe(el));

    return () => {
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate);
      resizeObserver.disconnect();
    };
  }, [isPensumView, pathname]);

  return (
    <button
      ref={buttonRef}
      onClick={toggleTheme}
      className={`fixed top-4 right-3 sm:right-4 z-50 rounded-full px-3 py-2 sm:px-4 shadow transition ${isPensumView && hideInPensum ? 'inline-flex opacity-0 pointer-events-none' : 'inline-flex'}
        ${theme === 'dark'
          ? 'bg-gray-800 text-gray-200 hover:bg-gray-700 border border-gray-700'
          : 'bg-gray-200 text-gray-800 hover:bg-gray-300 border border-gray-300'}`}
      aria-label="Cambiar tema"
      title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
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
