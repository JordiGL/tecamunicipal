import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  buildDocumentsQueryString,
  hasActiveDocumentFilters,
  parseDocumentFilters,
} from "./document-filters";

describe("document filters", () => {
  it("normaliza valores válidos e ignora categorías o fechas inválidas", () => {
    const filters = parseDocumentFilters({
      q: "  pressupost  ",
      categoria: "plens",
      des: "2026-11-01",
      fins: "2026-12-31",
      offset: "8",
      limit: "999",
    });

    expect(filters).toEqual({
      q: "pressupost",
      categoria: "plens",
      des: "2026-11-01",
      fins: "2026-12-31",
      offset: 8,
      limit: MAX_PAGE_SIZE,
    });

    const invalid = parseDocumentFilters({
      categoria: "inventada",
      des: "2026-02-30",
      offset: "-5",
      limit: "0",
    });

    expect(invalid).toEqual({
      q: "",
      categoria: undefined,
      des: undefined,
      fins: undefined,
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
    });
  });

  it("construye query string limpia y detecta filtros activos", () => {
    expect(buildDocumentsQueryString({})).toBe("");
    expect(hasActiveDocumentFilters({})).toBe(false);
    expect(
      buildDocumentsQueryString({ q: "ple", categoria: "plens", des: "2026-12-01" }),
    ).toBe("?q=ple&categoria=plens&des=2026-12-01");
    expect(hasActiveDocumentFilters({ categoria: "bans" })).toBe(true);
  });
});
