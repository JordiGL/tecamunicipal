import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { APP } from "./app";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      expect(typeof value).toBe("string");
      expect((value as string).trim().length).toBeGreaterThan(0);
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe("messages integrity", () => {
  it("todos los idiomas configurados existen, no tienen cadenas vacías y comparten exactamente las mismas claves", () => {
    const perLocale = APP.locales.map((locale) => {
      const filePath = path.resolve(process.cwd(), "messages", `${locale}.json`);
      const content = JSON.parse(readFileSync(filePath, "utf-8")) as Record<string, unknown>;
      return { locale, keys: flattenKeys(content) };
    });

    const baseline = perLocale[0];
    expect(baseline).toBeDefined();
    expect(baseline!.keys.length).toBeGreaterThan(0);

    for (const entry of perLocale.slice(1)) {
      expect(entry.keys).toEqual(baseline!.keys);
    }
  });
});
