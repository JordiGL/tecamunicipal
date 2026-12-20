import { describe, expect, it, vi } from "vitest";
import { submitRemovalRequest } from "./removal.service";
import type { RemovalRepository } from "./removal.repository";

describe("removal.service", () => {
  it("valida campos, rechaza propiedades desconocidas y guarda idempotentemente", async () => {
    const repo: RemovalRepository = {
      createIdempotent: vi.fn().mockResolvedValue({ id: "rem_1", created: true }),
    };

    const invalidExtraField = await submitRemovalRequest(
      {
        clientRequestId: "12345678-abcd",
        reference: "https://seu.exemple.cat/doc/1",
        reason: "Aquest enllaç té dades incorrectes.",
        extraHackerField: true,
      },
      repo,
    );
    expect(invalidExtraField.ok).toBe(false);
    expect(repo.createIdempotent).not.toHaveBeenCalled();

    const valid = await submitRemovalRequest(
      {
        clientRequestId: "12345678-abcd",
        reference: "https://seu.exemple.cat/doc/1",
        expedient: "",
        reason: "Aquest enllaç porta a un document antic.",
        email: "",
      },
      repo,
    );

    expect(valid).toEqual({ ok: true, id: "rem_1", created: true });
    expect(repo.createIdempotent).toHaveBeenCalledWith({
      clientRequestId: "12345678-abcd",
      reference: "https://seu.exemple.cat/doc/1",
      expedient: null,
      reason: "Aquest enllaç porta a un document antic.",
      email: null,
    });
  });
});
