import { APP } from "@/config/app";
import { createPkceS256Challenge, generateOpaqueToken } from "./crypto";
import {
  prismaAuthRepository,
  type AuthRepository,
  type AuthenticatedUser,
} from "./auth.repository";
import { createSessionForEmail } from "./auth.service";

const GOOGLE_OAUTH_PURPOSE = "google_oauth";
const OAUTH_STATE_TTL_MS = 5 * 60 * 1000;

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export async function startGoogleOAuthFlow(
  origin: string,
  locale: string = APP.defaultLocale,
  repo: AuthRepository = prismaAuthRepository,
): Promise<{ ok: true; authorizeUrl: string } | { ok: false; error: "NOT_CONFIGURED" }> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return { ok: false, error: "NOT_CONFIGURED" };
  }

  const safeLocale = APP.locales.some((loc) => loc === locale)
    ? locale
    : APP.defaultLocale;
  const state = generateOpaqueToken();
  const codeVerifier = generateOpaqueToken();
  const codeChallenge = createPkceS256Challenge(codeVerifier);

  await repo.createChallenge({
    challenge: state,
    purpose: GOOGLE_OAUTH_PURPOSE,
    codeVerifier,
    locale: safeLocale,
    expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS),
  });

  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });

  return {
    ok: true,
    authorizeUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  };
}

export async function completeGoogleOAuthFlow(
  params: { code: string; state: string; origin: string },
  repo: AuthRepository = prismaAuthRepository,
  fetchFn: typeof fetch = fetch,
): Promise<
  | {
      ok: true;
      user: AuthenticatedUser;
      sessionToken: string;
      expiresAt: Date;
      locale: string;
    }
  | { ok: false; error: "NOT_CONFIGURED" | "INVALID_STATE" | "OAUTH_FAILED"; locale: string }
> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return { ok: false, error: "NOT_CONFIGURED", locale: APP.defaultLocale };
  }

  const stored = await repo.consumeChallenge(
    params.state,
    GOOGLE_OAUTH_PURPOSE,
    new Date(),
  );
  if (!stored || !stored.codeVerifier) {
    return { ok: false, error: "INVALID_STATE", locale: APP.defaultLocale };
  }

  const redirectUri = `${params.origin}/api/auth/google/callback`;
  const tokenRes = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code: params.code,
      code_verifier: stored.codeVerifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    return { ok: false, error: "OAUTH_FAILED", locale: stored.locale };
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return { ok: false, error: "OAUTH_FAILED", locale: stored.locale };
  }

  const userInfoRes = await fetchFn(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    },
  );
  if (!userInfoRes.ok) {
    return { ok: false, error: "OAUTH_FAILED", locale: stored.locale };
  }

  const profile = (await userInfoRes.json()) as {
    email?: string;
    email_verified?: boolean;
  };
  if (!profile.email || profile.email_verified !== true) {
    return { ok: false, error: "OAUTH_FAILED", locale: stored.locale };
  }

  const session = await createSessionForEmail(profile.email, stored.locale, repo);
  return { ok: true, ...session, locale: stored.locale };
}
