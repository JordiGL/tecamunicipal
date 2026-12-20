import { describe, expect, it } from "vitest";
import {
  isThemePreference,
  readThemeCookieFromString,
  resolveThemeClass,
} from "./theme";

describe("theme helpers", () => {
  it("valida únicamente preferencias permitidas", () => {
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("blue")).toBe(false);
    expect(isThemePreference(undefined)).toBe(false);
  });

  it("resuelve la clase final teniendo en cuenta la preferencia del sistema", () => {
    expect(resolveThemeClass("light", true)).toBe("light");
    expect(resolveThemeClass("dark", false)).toBe("dark");
    expect(resolveThemeClass("system", true)).toBe("dark");
    expect(resolveThemeClass("system", false)).toBe("light");
  });

  it("extrae correctamente la cookie de tema si es válida", () => {
    expect(readThemeCookieFromString("a=1; tecamunicipal_theme=dark; b=2")).toBe("dark");
    expect(readThemeCookieFromString("tecamunicipal_theme=light")).toBe("light");
    expect(readThemeCookieFromString("tecamunicipal_theme=invalid")).toBeNull();
    expect(readThemeCookieFromString("otra=1")).toBeNull();
  });
});
