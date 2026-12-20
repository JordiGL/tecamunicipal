import { useSyncExternalStore } from "react";
import { APP } from "@/config/app";

/** Una preferencia que se recuerda en este dispositivo, sin errores de hidratación. */
export function createPreference<T>(
  name: string,
  initial: T,
  isValid: (value: unknown) => value is T,
) {
  const key = `${APP.storage}:${name}`;
  const listeners = new Set<() => void>();
  let current: T | undefined;

  function read(): T {
    if (current !== undefined) return current;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      current = isValid(saved) ? saved : initial;
    } catch {
      current = initial;
    }
    return current;
  }

  function write(next: T) {
    current = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Sin sitio o en modo privado: vale hasta cerrar la página.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return () => [useSyncExternalStore(subscribe, read, () => initial), write] as const;
}
