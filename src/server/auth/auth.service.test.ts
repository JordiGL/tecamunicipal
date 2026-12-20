import { describe, expect, it, vi } from "vitest";
import {
  deleteUserAccount,
  logoutAllUserSessions,
  requestMagicLink,
  verifyEmailCodeAndCreateSession,
  verifyMagicLinkAndCreateSession,
} from "./auth.service";
import type { AuthRepository } from "./auth.repository";

function makeAuthRepo(overrides?: Partial<AuthRepository>): AuthRepository {
  return {
    findUserByEmail: vi.fn().mockResolvedValue(null),
    findUserById: vi.fn().mockResolvedValue(null),
    upsertUserByEmail: vi.fn().mockResolvedValue({
      id: "user_1",
      email: "veina@exemple.cat",
      role: "member",
      locale: "ca",
    }),
    createMagicLinkToken: vi.fn().mockResolvedValue(undefined),
    consumeMagicLinkToken: vi.fn().mockResolvedValue({ email: "veina@exemple.cat" }),
    verifyAndConsumeEmailCode: vi.fn().mockResolvedValue({ email: "veina@exemple.cat" }),
    createSession: vi.fn().mockResolvedValue(undefined),
    findValidSessionUser: vi.fn().mockResolvedValue(null),
    revokeAllUserSessions: vi.fn().mockResolvedValue(undefined),
    deleteUserById: vi.fn().mockResolvedValue(true),
    createChallenge: vi.fn().mockResolvedValue(undefined),
    consumeChallenge: vi.fn().mockResolvedValue(null),
    listPasskeysByUser: vi.fn().mockResolvedValue([]),
    findPasskeyByCredentialId: vi.fn().mockResolvedValue(null),
    createPasskey: vi.fn(),
    updatePasskeyUsage: vi.fn().mockResolvedValue(undefined),
    deletePasskeyForOwner: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe("auth.service", () => {
  it("genera código OTP de 6 dígitos + token y guarda únicamente sus hashes", async () => {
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
    const saved = vi.mocked(repo.createMagicLinkToken).mock.calls[0]![0];
    expect(saved.email).toBe("veina@exemple.cat");
    expect(saved.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(saved.codeHash).toMatch(/^[a-f0-9]{64}$/);
    const deliveredCode = vi.mocked(delivery.sendMagicLink).mock.calls[0]![2];
    expect(deliveredCode).toMatch(/^\d{6}$/);
  });

  it("verifica código OTP de 6 dígitos y rechaza formatos o códigos inválidos", async () => {
    const repo = makeAuthRepo();
    const badFormat = await verifyEmailCodeAndCreateSession(
      { email: "veina@exemple.cat", code: "123" },
      repo,
    );
    expect(badFormat).toEqual({ ok: false, error: "VALIDATION_ERROR" });

    const ok = await verifyEmailCodeAndCreateSession(
      { email: "veina@exemple.cat", code: "654321", locale: "ca" },
      repo,
    );
    expect(ok.ok).toBe(true);
    expect(repo.createSession).toHaveBeenCalledTimes(1);

    const wrongRepo = makeAuthRepo({
      verifyAndConsumeEmailCode: vi.fn().mockResolvedValue(null),
    });
    const rejected = await verifyEmailCodeAndCreateSession(
      { email: "veina@exemple.cat", code: "000000" },
      wrongRepo,
    );
    expect(rejected).toEqual({ ok: false, error: "INVALID_CODE" });
  });

  it("verifica enlace mágico de un solo uso, cierra sesiones y borra cuenta RGPD", async () => {
    const repo = makeAuthRepo();
    const result = await verifyMagicLinkAndCreateSession("token-de-prova", "ca", repo);
    expect(result?.user.email).toBe("veina@exemple.cat");

    await logoutAllUserSessions("user_1", repo);
    expect(repo.revokeAllUserSessions).toHaveBeenCalledTimes(1);
    expect(await deleteUserAccount("user_1", repo)).toBe(true);
  });
});
