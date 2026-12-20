/** Todo lo propio de esta web. El nombre, el dominio y los idiomas no se escriben en ningún otro sitio. */
export const APP = {
  name: "Teca Municipal",
  url: "https://tecamunicipal.cat",
  /** Prefijo de lo que se guarda en el navegador: `${APP.storage}:vista`. */
  storage: "tecamunicipal",
  /** Cookie del tema (claro, oscuro o dispositivo) para renderizar en servidor sin parpadeo. */
  themeCookie: "tecamunicipal_theme",
  /** Cookie de sesión httpOnly para cuentas opcionales. */
  sessionCookie: "tecamunicipal_session",
  locales: ["ca", "es"],
  defaultLocale: "ca",
  timeZone: "Europe/Madrid",
  /** true: web pública indexable por buscadores. */
  indexable: true,
} as const;

export type Locale = (typeof APP.locales)[number];

export function getAppDomain(): string {
  return new URL(APP.url).host;
}
