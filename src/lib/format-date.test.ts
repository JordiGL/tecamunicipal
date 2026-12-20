import { describe, expect, it } from "vitest";
import { formatMunicipalDate } from "./format-date";

describe("formatMunicipalDate", () => {
  it("formatea fechas consistentemente en Europe/Madrid", () => {
    // 23:30 UTC del 18 de diciembre ya es 19/12 en Europe/Madrid (UTC+1)
    expect(formatMunicipalDate("2026-12-18T23:30:00.000Z", "ca")).toBe("19/12/2026");
    expect(formatMunicipalDate("2026-12-18T09:00:00.000Z", "ca")).toBe("18/12/2026");
  });

  it("devuelve cadena vacía ante fecha inválida", () => {
    expect(formatMunicipalDate("fecha-invalida")).toBe("");
  });
});
