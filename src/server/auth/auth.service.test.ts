import { describe, expect, it, vi } from "vitest";
import {
  deleteUserAccount,
  logoutAllUserSessions,
  requestMagicLink,
  verifyMagicLinkAndCreateSession,
} from "./auth.service";
import type { AuthRepository } from "./auth.repository";

function makeAuthRepo(overrides?: Partial<AuthRepository>): AuthRepository {
  return {
    findUserByEmail: vi.fn().mockResolvedValue(null),
    upsertUserByEmail: vi.fn().mockResolvedValue({
      id: "user_1",
      email: "veina@exemple.cat",
      role: "member",
      locale: "ca",
    }),
    createMagicLinkToken: vi.fn().mockResolvedValue(undefined),
    consumeMagicLinkToken: vi.fn().mockResolvedValue({ email: "veina@exemple.cat" }),
    createSession: vi.fn().mockResolvedValue(undefined),
    findValidSessionUser: vi.fn().mockResolvedValue(null),
    revokeAllUserSessions: vi.fn().mockResolvedValue(undefined),
    deleteUserById: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe("auth.service", () => {
  it("rechaza correos inválidos o campos extra y guarda solo el hash del token", async () => {
    const repo = makeAuthRepo();
    const delivery = { sendMagicLink: vi.fn().mockResolvedValue(undefined) };

    const invalid = await requestMagicLink(
      { email: "no-valid", extra: true },
      "http://localhost:3000",
      repo,
      delivery,
    );
    expect(invalid).toEqual({ ok: false, error: "INVALID_EMAIL" });
    expect(repo.createMagicLinkToken).not.toHaveBeenCalled();

    const valid = await requestMagicLink(
      { email: "  VEINA@Exemple.cat " },
      "http://localhost:3000",
      repo,
      delivery,
    );
    expect(valid.ok).toBe(true);
    expect(repo.createMagicLinkToken).toHaveBeenCalledTimes(1);
    const saved = vi.mocked(repo.createMagicLinkToken).mock.calls[0]![0];
    expect(saved.email).toBe("veina@exemple.cat");
    expect(saved.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(delivery.sendMagicLink).toHaveBeenCalledTimes(1);
  });

  it("verifica enlace mágico de un solo uso y crea sesión hasheada", async () => {
    const repo = makeAuthRepo();
    const result = await verifyMagicLinkAndCreateSession("token-de-prova", "ca", repo);
    expect(result).not.toBeNull();
    expect(result?.user.email).toBe("veina@exemple.cat");
    expect(repo.createSession).toHaveBeenCalledTimes(1);

    const expiredRepo = makeAuthRepo({
      consumeMagicLinkToken: vi.fn().mockResolvedValue(null),
    });
    expect(await verifyMagicLinkAndCreateSession("usat", "ca", expiredRepo)).toBeNull();
  });

  it("anula todas las sesiones al salir y borra cuenta RGPD", async () => {
    const repo = makeAuthRepo();
    await logoutAllUserSessions("user_1", repo);
    expect(repo.revokeAllUserSessions).toHaveBeenCalledTimes(1);

    expect(await deleteUserAccount("user_1", repo)).toBe(true);
    expect(repo.deleteUserById).toHaveBeenCalledWith("user_1");
  });
});
