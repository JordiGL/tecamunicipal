import { APP } from "@/config/app";
import {
  magicLinkRequestSchema,
  verifyEmailCodeSchema,
} from "@/lib/auth-schema";
import {
  generateOpaqueToken,
  generateSixDigitCode,
  hashEmailCode,
  hashToken,
} from "./crypto";
import { sendAuthCodeEmail } from "@/server/mail/mailer";
import {
  prismaAuthRepository,
  type AuthRepository,
  type AuthenticatedUser,
} from "./auth.repository";

const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

export interface MagicLinkDelivery {
  sendMagicLink(
    email: string,
    verifyUrl: string,
    code: string,
    locale: string,
  ): Promise<void>;
}

const defaultDelivery: MagicLinkDelivery = {
  async sendMagicLink(email, verifyUrl, code, locale) {
    await sendAuthCodeEmail({ to: email, verifyUrl, code, locale });
  },
};

export type RequestMagicLinkResult =
  | { ok: true; verifyPath: string; devMagicUrl?: string; devCode?: string }
  | { ok: false; error: "INVALID_EMAIL" };

export function resolveAdminRoleOverride(email: string): "ADMIN" | undefined {
  const adminList = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return adminList.includes(email.toLowerCase()) ? "ADMIN" : undefined;
}

export async function createSessionForEmail(
  email: string,
  locale: string = APP.defaultLocale,
  repo: AuthRepository = prismaAuthRepository,
): Promise<{ user: AuthenticatedUser; sessionToken: string; expiresAt: Date }> {
  const safeLocale = APP.locales.some((loc) => loc === locale)
    ? locale
    : APP.defaultLocale;
  const user = await repo.upsertUserByEmail(
    email.trim().toLowerCase(),
    safeLocale,
    resolveAdminRoleOverride(email),
  );

  const sessionToken = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await repo.createSession({
    tokenHash: hashToken(sessionToken),
    userId: user.id,
    expiresAt,
  });

  return { user, sessionToken, expiresAt };
}

export async function createSessionForExistingUser(
  user: AuthenticatedUser,
  repo: AuthRepository = prismaAuthRepository,
): Promise<{ user: AuthenticatedUser; sessionToken: string; expiresAt: Date }> {
  const sessionToken = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await repo.createSession({
    tokenHash: hashToken(sessionToken),
    userId: user.id,
    expiresAt,
  });
  return { user, sessionToken, expiresAt };
}

export async function requestMagicLink(
  payload: unknown,
  origin: string,
  repo: AuthRepository = prismaAuthRepository,
  delivery: MagicLinkDelivery = defaultDelivery,
): Promise<RequestMagicLinkResult> {
  const parsed = magicLinkRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "INVALID_EMAIL" };
  }

  const email = parsed.data.email;
  const existing = await repo.findUserByEmail(email);
  const rawToken = generateOpaqueToken();
  const rawCode = generateSixDigitCode();
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS);

  await repo.createMagicLinkToken({
    tokenHash: hashToken(rawToken),
    codeHash: hashEmailCode(email, rawCode),
    email,
    userId: existing?.id ?? null,
    expiresAt,
  });

  const requestedLocale = APP.locales.some((loc) => loc === parsed.data.locale)
    ? parsed.data.locale!
    : APP.defaultLocale;
  const verifyPath = `/api/auth/verify?token=${encodeURIComponent(rawToken)}&locale=${requestedLocale}`;
  const verifyUrl = `${origin}${verifyPath}`;
  await delivery.sendMagicLink(email, verifyUrl, rawCode, requestedLocale);

  const exposeDevLink =
    process.env.ALLOW_DEV_MAGIC_LINK === "true" &&
    process.env.VERCEL_ENV !== "production";

  return {
    ok: true,
    verifyPath,
    ...(exposeDevLink ? { devMagicUrl: verifyPath, devCode: rawCode } : {}),
  };
}

export async function verifyMagicLinkAndCreateSession(
  rawToken: string,
  locale: string = APP.defaultLocale,
  repo: AuthRepository = prismaAuthRepository,
): Promise<{ user: AuthenticatedUser; sessionToken: string; expiresAt: Date } | null> {
  const cleaned = rawToken.trim();
  if (!cleaned || cleaned.length > 200) return null;

  const consumed = await repo.consumeMagicLinkToken(hashToken(cleaned), new Date());
  if (!consumed) return null;

  return createSessionForEmail(consumed.email, locale, repo);
}

export async function verifyEmailCodeAndCreateSession(
  payload: unknown,
  repo: AuthRepository = prismaAuthRepository,
): Promise<
  | { ok: true; user: AuthenticatedUser; sessionToken: string; expiresAt: Date }
  | { ok: false; error: "VALIDATION_ERROR" | "INVALID_CODE" }
> {
  const parsed = verifyEmailCodeSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const { email, code, locale } = parsed.data;
  const consumed = await repo.verifyAndConsumeEmailCode(
    email,
    hashEmailCode(email, code),
    MAX_OTP_ATTEMPTS,
    new Date(),
  );
  if (!consumed) {
    return { ok: false, error: "INVALID_CODE" };
  }

  const session = await createSessionForEmail(
    consumed.email,
    locale ?? APP.defaultLocale,
    repo,
  );
  return { ok: true, ...session };
}

export async function resolveSessionUser(
  rawSessionToken: string | undefined,
  repo: AuthRepository = prismaAuthRepository,
): Promise<AuthenticatedUser | null> {
  if (!rawSessionToken || rawSessionToken.length > 200) return null;
  return repo.findValidSessionUser(hashToken(rawSessionToken), new Date());
}

export async function logoutAllUserSessions(
  userId: string,
  repo: AuthRepository = prismaAuthRepository,
): Promise<void> {
  await repo.revokeAllUserSessions(userId, new Date());
}

export async function deleteUserAccount(
  userId: string,
  repo: AuthRepository = prismaAuthRepository,
): Promise<boolean> {
  return repo.deleteUserById(userId);
}
