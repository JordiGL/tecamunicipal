import { describe, expect, it, vi } from "vitest";
import {
  createPasskeyLoginOptions,
  createPasskeyRegistrationOptions,
  removeUserPasskey,
  resolveRpIdFromOrigin,
} from "./passkeys.service";
import type { AuthRepository } from "./auth.repository";

function makeRepo(overrides?: Partial<AuthRepository>): AuthRepository {
  return {
    findUserByEmail: vi.fn().mockResolvedValue(null),
    findUserById: vi.fn().mockResolvedValue(null),
    upsertUserByEmail: vi.fn(),
    createMagicLinkToken: vi.fn(),
    consumeMagicLinkToken: vi.fn(),
    verifyAndConsumeEmailCode: vi.fn(),
    createSession: vi.fn(),
    findValidSessionUser: vi.fn(),
    revokeAllUserSessions: vi.fn(),
    deleteUserById: vi.fn(),
    createChallenge: vi.fn().mockResolvedValue(undefined),
    consumeChallenge: vi.fn().mockResolvedValue(null),
    listPasskeysByUser: vi.fn().mockResolvedValue([]),
    findPasskeyByCredentialId: vi.fn().mockResolvedValue(null),
    createPasskey: vi.fn(),
    updatePasskeyUsage: vi.fn(),
    deletePasskeyForOwner: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe("passkeys.service", () => {
  it("resuelve rpID desde el origen y genera challenges para registro y login", async () => {
    expect(resolveRpIdFromOrigin("https://tecamunicipal.cat")).toBe("tecamunicipal.cat");
    expect(resolveRpIdFromOrigin("http://127.0.0.1:3100")).toBe("127.0.0.1");

    const repo = makeRepo();
    const regOpts = await createPasskeyRegistrationOptions(
      { id: "u_1", email: "veina@exemple.cat", role: "member", locale: "ca" },
      "https://tecamunicipal.cat",
      repo,
    );
    expect(regOpts.rp.id).toBe("tecamunicipal.cat");
    expect(regOpts.challenge.length).toBeGreaterThan(10);

    const loginOpts = await createPasskeyLoginOptions({}, "https://tecamunicipal.cat", repo);
    expect(loginOpts.rpId).toBe("tecamunicipal.cat");
    expect(repo.createChallenge).toHaveBeenCalledTimes(2);
  });

  it("filtra siempre por dueño al eliminar una passkey", async () => {
    const repo = makeRepo();
    expect(await removeUserPasskey("u_1", "pk_1", repo)).toBe(true);
    expect(repo.deletePasskeyForOwner).toHaveBeenCalledWith("u_1", "pk_1");
    expect(await removeUserPasskey("u_1", "   ", repo)).toBe(false);
  });
});
