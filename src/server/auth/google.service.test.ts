import { afterEach, describe, expect, it, vi } from "vitest";
import {
  completeGoogleOAuthFlow,
  isGoogleOAuthConfigured,
  startGoogleOAuthFlow,
} from "./google.service";
import type { AuthRepository } from "./auth.repository";

const originalId = process.env.GOOGLE_CLIENT_ID;
const originalSecret = process.env.GOOGLE_CLIENT_SECRET;

afterEach(() => {
  process.env.GOOGLE_CLIENT_ID = originalId;
  process.env.GOOGLE_CLIENT_SECRET = originalSecret;
});

function makeRepo(overrides?: Partial<AuthRepository>): AuthRepository {
  return {
    findUserByEmail: vi.fn().mockResolvedValue(null),
    findUserById: vi.fn().mockResolvedValue(null),
    upsertUserByEmail: vi.fn().mockResolvedValue({
      id: "u_google",
      email: "persona@gmail.com",
      role: "member",
      locale: "es",
    }),
    createMagicLinkToken: vi.fn(),
    consumeMagicLinkToken: vi.fn(),
    verifyAndConsumeEmailCode: vi.fn(),
    createSession: vi.fn().mockResolvedValue(undefined),
    findValidSessionUser: vi.fn(),
    revokeAllUserSessions: vi.fn(),
    deleteUserById: vi.fn(),
    createChallenge: vi.fn().mockResolvedValue(undefined),
    consumeChallenge: vi.fn().mockResolvedValue({
      id: "ch_1",
      challenge: "state-123",
      purpose: "google_oauth",
      codeVerifier: "verifier-xyz",
      userId: null,
      locale: "es",
      expiresAt: new Date(Date.now() + 60_000),
    }),
    listPasskeysByUser: vi.fn().mockResolvedValue([]),
    findPasskeyByCredentialId: vi.fn(),
    createPasskey: vi.fn(),
    updatePasskeyUsage: vi.fn(),
    deletePasskeyForOwner: vi.fn(),
    ...overrides,
  };
}

describe("google.service", () => {
  it("informa NOT_CONFIGURED si faltan credenciales OAuth", async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(isGoogleOAuthConfigured()).toBe(false);
    expect(await startGoogleOAuthFlow("https://tecamunicipal.cat", "ca", makeRepo())).toEqual({
      ok: false,
      error: "NOT_CONFIGURED",
    });
  });

  it("genera URL PKCE+state y completa el callback verificando email_verified", async () => {
    process.env.GOOGLE_CLIENT_ID = "client-id";
    process.env.GOOGLE_CLIENT_SECRET = "client-secret";
    expect(isGoogleOAuthConfigured()).toBe(true);

    const repo = makeRepo();
    const start = await startGoogleOAuthFlow("https://tecamunicipal.cat", "es", repo);
    expect(start.ok).toBe(true);
    if (start.ok) {
      expect(start.authorizeUrl).toContain("https://accounts.google.com/o/oauth2/v2/auth");
      expect(start.authorizeUrl).toContain("code_challenge_method=S256");
    }
    expect(repo.createChallenge).toHaveBeenCalledTimes(1);

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "tok" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ email: "persona@gmail.com", email_verified: true }),
          { status: 200 },
        ),
      );

    const done = await completeGoogleOAuthFlow(
      { code: "code-1", state: "state-123", origin: "https://tecamunicipal.cat" },
      repo,
      mockFetch,
    );
    expect(done.ok).toBe(true);
    if (done.ok) {
      expect(done.user.email).toBe("persona@gmail.com");
      expect(done.locale).toBe("es");
    }
  });
});
