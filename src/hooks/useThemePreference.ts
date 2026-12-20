"use client";

import { useEffect, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { APP } from "@/config/app";
import {
  readThemeCookieFromString,
  resolveThemeClass,
  type ThemePreference,
} from "@/lib/theme";
import { withViewTransition } from "@/lib/view-transition";

const listeners = new Set<() => void>();
let currentTheme: ThemePreference | null = null;
let systemPrefersDark: boolean | null = null;
let mediaListening = false;
let fallbackTimer: number | undefined;

function emit() {
  listeners.forEach((listener) => listener());
}

function getSystemDark(): boolean {
  if (typeof window === "undefined") return false;
  if (systemPrefersDark === null) {
    systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  if (!mediaListening) {
    mediaListening = true;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", (event) => {
      systemPrefersDark = event.matches;
      if (currentTheme === "system") {
        applyDocumentTheme(event.matches);
      } else {
        emit();
      }
    });
  }
  return systemPrefersDark;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientTheme(fallback: ThemePreference): ThemePreference {
  if (currentTheme !== null) return currentTheme;
  if (typeof document !== "undefined") {
    currentTheme = readThemeCookieFromString(document.cookie) ?? fallback;
    return currentTheme;
  }
  return fallback;
}

function applyDocumentTheme(nextDark: boolean): void {
  if (typeof document === "undefined") {
    emit();
    return;
  }
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const runUpdate = () => {
    document.documentElement.classList.toggle("dark", nextDark);
    flushSync(() => {
      emit();
    });
  };

  if (reduced) {
    runUpdate();
    return;
  }

  const supportsViewTransition =
    typeof (document as Document & { startViewTransition?: unknown }).startViewTransition ===
    "function";

  if (supportsViewTransition) {
    // El navegador captura el fotograma anterior y funde toda la pantalla en 200 ms.
    withViewTransition(runUpdate);
    return;
  }

  // Respaldo CSS: activamos las transiciones antes de alternar la clase `dark`.
  document.documentElement.classList.add("theme-transition");
  runUpdate();
  window.clearTimeout(fallbackTimer);
  fallbackTimer = window.setTimeout(() => {
    document.documentElement.classList.remove("theme-transition");
  }, 220);
}

export function setThemePreference(next: ThemePreference): void {
  currentTheme = next;
  if (typeof document !== "undefined") {
    document.cookie = `${APP.themeCookie}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    const resolved = resolveThemeClass(next, getSystemDark());
    applyDocumentTheme(resolved === "dark");
    return;
  }
  emit();
}

/**
 * Fuente única de verdad para el tema en cliente: sincroniza el botón rápido del pie
 * del menú, el cajón móvil y el selector de Opcions sin sobrescribir cambios con `initialTheme`.
 */
export function useThemePreference(initialTheme: ThemePreference) {
  const theme = useSyncExternalStore(
    subscribe,
    () => getClientTheme(initialTheme),
    () => initialTheme,
  );

  const prefersDark = useSyncExternalStore(
    subscribe,
    () => getSystemDark(),
    () => initialTheme === "dark",
  );

  const isDark = resolveThemeClass(theme, prefersDark) === "dark";

  // Solo sincroniza el DOM al hidratar cuando el modo es "system".
  useEffect(() => {
    if (theme === "system") {
      document.documentElement.classList.toggle("dark", isDark);
    }
  }, [theme, isDark]);

  return {
    theme,
    isDark,
    setTheme: setThemePreference,
    toggleTheme: () => setThemePreference(isDark ? "light" : "dark"),
  };
}
