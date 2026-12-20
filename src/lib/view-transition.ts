/**
 * Envuelve un cambio visual con View Transitions si el navegador lo soporta
 * y el usuario no ha activado «reducir movimiento».
 * Devuelve `true` si se aplicó mediante View Transition.
 */
export function withViewTransition(update: () => void): boolean {
  if (typeof document === "undefined") {
    update();
    return false;
  }
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => void;
  };
  if (reduced || typeof doc.startViewTransition !== "function") {
    update();
    return false;
  }
  doc.startViewTransition(update);
  return true;
}
