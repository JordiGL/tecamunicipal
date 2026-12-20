import { APP } from "@/config/app";

/**
 * Formatea fechas siempre en la misma zona horaria (Europe/Madrid) en servidor y navegador
 * para evitar discrepancias de hidratación en React.
 */
export function formatMunicipalDate(isoOrDate: string | Date, locale: string = APP.defaultLocale): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: APP.timeZone,
  }).format(date);
}
