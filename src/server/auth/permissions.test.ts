import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROUTE_PERMISSIONS, canAccessRoute } from "./permissions";

function collectRouteFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectRouteFiles(full));
    } else if (entry.name === "route.ts") {
      results.push(full);
    }
  }
  return results;
}

describe("ROUTE_PERMISSIONS audit", () => {
  it("todas las rutas HTTP bajo src/app/api tienen su permiso declarado explícitamente", () => {
    const apiRoot = path.resolve(process.cwd(), "src/app/api");
    const files = collectRouteFiles(apiRoot);
    const declared = new Set<string>(Object.keys(ROUTE_PERMISSIONS));
    const discovered: string[] = [];

    for (const file of files) {
      const content = readFileSync(file, "utf-8");
      const rel = path
        .relative(apiRoot, path.dirname(file))
        .split(path.sep)
        .join("/");
      const routePath = `/api/${rel}`;
      const methods = [
        ...content.matchAll(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\b/g),
      ].map((m) => m[1]!);

      for (const method of methods) {
        const key = `${method} ${routePath}`;
        discovered.push(key);
        expect(declared.has(key), `Falta declarar permiso para: ${key}`).toBe(true);
      }
    }

    expect(discovered.length).toBeGreaterThan(0);
    // Ninguna ruta sin permiso deja pasar a nadie.
    expect(canAccessRoute("admin", "GET /api/ruta-sin-permiso")).toBe(false);
    expect(canAccessRoute("visitor", "GET /api/subscriptions")).toBe(false);
    expect(canAccessRoute("member", "GET /api/subscriptions")).toBe(true);
  });
});
