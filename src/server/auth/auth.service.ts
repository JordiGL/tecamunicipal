import { APP } from "@/config/app";
import { magicLinkRequestSchema } from "@/lib/auth-schema";
import { generateOpaqueToken, hashToken } from "./crypto";
import {
  prismaAuthRepository,
  type AuthRepository,
  type AuthenticatedUser,
} from "./auth.repository";

const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface MagicLinkDelivery {
  sendMagicLink(email: string, verifyUrl: string): Promise<void>;
}

const defaultDelivery: MagicLinkDelivery = {
  async sendMagicLink(email, verifyUrl) {
    // En producción se conectará con proveedor SMTP/Resend vía env; nunca loguear secretos en prod.
    if (process.env.NODE_ENV !== "production") {
      console.info(`[auth] Enlace mágico generado para ${email}: ${verifyUrl}`);
    }
  },
};

export type RequestMagicLinkResult =
  | { ok: true; verifyPath: string; devMagicUrl?: string }
  | { ok: false; error: "INVALID_EMAIL" };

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
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS);

  await repo.createMagicLinkToken({
    tokenHash,
    email,
    userId: existing?.id ?? null,
    expiresAt,
  });

  const requestedLocale = APP.locales.some((loc) => loc === parsed.data.locale)
    ? parsed.data.locale!
    : APP.defaultLocale;
  const verifyPath = `/api/auth/verify?token=${encodeURIComponent(rawToken)}&locale=${requestedLocale}`;
  const verifyUrl = `${origin}${verifyPath}`;
  await delivery.sendMagicLink(email, verifyUrl);

  const exposeDevLink =
    process.env.ALLOW_DEV_MAGIC_LINK === "true" &&
    process.env.VERCEL_ENV !== "production";

  return {
    ok: true,
    verifyPath,
    ...(exposeDevLink ? { devMagicUrl: verifyPath } : {}),
  };
}

export async function verifyMagicLinkAndCreateSession(
  rawToken: string,
  locale: string = APP.defaultLocale,
  repo: AuthRepository = prismaAuthRepository,
): Promise<{ user: AuthenticatedUser; sessionToken: string; expiresAt: Date } | null> {
  const cleaned = rawToken.trim();
  if (!cleaned || cleaned.length > 200) return null;

  const now = new Date();
  const consumed = await repo.consumeMagicLinkToken(hashToken(cleaned), now);
  if (!consumed) return null;

  const safeLocale = APP.locales.some((loc) => loc === locale)
    ? locale
    : APP.defaultLocale;
  const adminList = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  const roleOverride = adminList.includes(consumed.email.toLowerCase())
    ? "ADMIN"
    : undefined;
  const user = await repo.upsertUserByEmail(consumed.email, safeLocale, roleOverride);

  const sessionToken = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await repo.createSession({
    tokenHash: hashToken(sessionToken),
    userId: user.id,
    expiresAt,
  });

  return { user, sessionToken, expiresAt };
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
