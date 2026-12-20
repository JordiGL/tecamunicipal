import { APP } from "@/config/app";

export type ThemePreference = "light" | "dark" | "system";

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveThemeClass(
  preference: ThemePreference,
  prefersDark: boolean,
): "light" | "dark" {
  if (preference === "system") return prefersDark ? "dark" : "light";
  return preference;
}

export function readThemeCookieFromString(cookieHeader: string): ThemePreference | null {
  const prefix = `${APP.themeCookie}=`;
  const part = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix));
  if (!part) return null;
  const value = part.slice(prefix.length);
  return isThemePreference(value) ? value : null;
}
