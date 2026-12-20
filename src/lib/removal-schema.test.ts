import { describe, expect, it } from "vitest";
import { removalRequestSchema } from "./removal-schema";

describe("removalRequestSchema", () => {
  it("acepta una solicitud válida con o sin correo", () => {
    const withoutEmail = removalRequestSchema.safeParse({
      reference: "https://seu.exemple.cat/doc/123",
      expedient: "EXP-2026/0012",
      reason: "L’enllaç ja no funciona a la seu electrònica.",
      email: "",
    });
    expect(withoutEmail.success).toBe(true);

    const withEmail = removalRequestSchema.safeParse({
      reference: "EXP-2026/0012",
      reason: "Sol·licito revisió del títol del registre.",
      email: "persona@exemple.cat",
    });
    expect(withEmail.success).toBe(true);
  });

  it("rechaza referencia corta, motivo insuficiente o correo mal formado", () => {
    const result = removalRequestSchema.safeParse({
      reference: "ab",
      reason: "curt",
      email: "no-es-un-correu",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain("reference");
      expect(fields).toContain("reason");
      expect(fields).toContain("email");
    }
  });
});
