import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";

import { APP } from "@/config/app";
import {
  passkeyLoginOptionsSchema,
  passkeyRegisterOptionsSchema,
} from "@/lib/auth-schema";
import {
  prismaAuthRepository,
  type AuthRepository,
  type AuthenticatedUser,
} from "./auth.repository";
import { createSessionForExistingUser } from "./auth.service";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const REGISTER_PURPOSE = "passkey_register";
const LOGIN_PURPOSE = "passkey_login";

export interface PasskeySummaryDto {
  id: string;
  deviceName: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export function resolveRpIdFromOrigin(origin: string): string {
  try {
    return new URL(origin).hostname;
  } catch {
    return new URL(APP.url).hostname;
  }
}

export async function listUserPasskeys(
  userId: string,
  repo: AuthRepository = prismaAuthRepository,
): Promise<PasskeySummaryDto[]> {
  const rows = await repo.listPasskeysByUser(userId);
  return rows.map((row) => ({
    id: row.id,
    deviceName: row.deviceName,
    createdAt: row.createdAt.toISOString(),
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
  }));
}

export async function removeUserPasskey(
  userId: string,
  passkeyId: string,
  repo: AuthRepository = prismaAuthRepository,
): Promise<boolean> {
  const cleaned = passkeyId.trim();
  if (!cleaned || cleaned.length > 80) return false;
  return repo.deletePasskeyForOwner(userId, cleaned);
}

export async function createPasskeyRegistrationOptions(
  user: AuthenticatedUser,
  origin: string,
  repo: AuthRepository = prismaAuthRepository,
) {
  const rpID = resolveRpIdFromOrigin(origin);
  const existing = await repo.listPasskeysByUser(user.id);

  const options = await generateRegistrationOptions({
    rpName: APP.name,
    rpID,
    userName: user.email,
    userID: new TextEncoder().encode(user.id),
    attestationType: "none",
    excludeCredentials: existing.map((cred) => ({
      id: cred.credentialId,
      transports: cred.transports as AuthenticatorTransport[],
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  });

  await repo.createChallenge({
    challenge: options.challenge,
    purpose: REGISTER_PURPOSE,
    userId: user.id,
    locale: user.locale,
    expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
  });

  return options;
}

export async function completePasskeyRegistration(
  user: AuthenticatedUser,
  payload: unknown,
  origin: string,
  repo: AuthRepository = prismaAuthRepository,
): Promise<
  | { ok: true; passkey: PasskeySummaryDto }
  | { ok: false; error: "VALIDATION_ERROR" | "INVALID_CHALLENGE" | "VERIFICATION_FAILED" }
> {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "VALIDATION_ERROR" };
  }
  const body = payload as {
    response?: RegistrationResponseJSON;
    challenge?: string;
    deviceName?: string;
  };
  if (!body.response || typeof body.challenge !== "string") {
    return { ok: false, error: "VALIDATION_ERROR" };
  }
  const metaCheck = passkeyRegisterOptionsSchema.safeParse({
    deviceName: body.deviceName,
  });
  if (!metaCheck.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const storedChallenge = await repo.consumeChallenge(
    body.challenge,
    REGISTER_PURPOSE,
    new Date(),
  );
  if (!storedChallenge || storedChallenge.userId !== user.id) {
    return { ok: false, error: "INVALID_CHALLENGE" };
  }

  const rpID = resolveRpIdFromOrigin(origin);
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: storedChallenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });
  } catch {
    return { ok: false, error: "VERIFICATION_FAILED" };
  }

  if (!verification.verified || !verification.registrationInfo) {
    return { ok: false, error: "VERIFICATION_FAILED" };
  }

  const { credential } = verification.registrationInfo;
  const saved = await repo.createPasskey({
    credentialId: credential.id,
    publicKey: credential.publicKey,
    counter: credential.counter,
    transports: credential.transports ?? [],
    deviceName: metaCheck.data.deviceName ?? "Dispositiu",
    userId: user.id,
  });

  return {
    ok: true,
    passkey: {
      id: saved.id,
      deviceName: saved.deviceName,
      createdAt: saved.createdAt.toISOString(),
      lastUsedAt: saved.lastUsedAt ? saved.lastUsedAt.toISOString() : null,
    },
  };
}

export async function createPasskeyLoginOptions(
  payload: unknown,
  origin: string,
  repo: AuthRepository = prismaAuthRepository,
) {
  const parsed = passkeyLoginOptionsSchema.safeParse(payload ?? {});
  const email = parsed.success ? parsed.data.email : undefined;
  const rpID = resolveRpIdFromOrigin(origin);

  let allowCredentials:
    | { id: string; transports?: AuthenticatorTransport[] }[]
    | undefined;

  if (email) {
    const user = await repo.findUserByEmail(email);
    if (user) {
      const creds = await repo.listPasskeysByUser(user.id);
      if (creds.length > 0) {
        allowCredentials = creds.map((cred) => ({
          id: cred.credentialId,
          transports: cred.transports as AuthenticatorTransport[],
        }));
      }
    }
  }

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
    allowCredentials,
  });

  await repo.createChallenge({
    challenge: options.challenge,
    purpose: LOGIN_PURPOSE,
    expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
  });

  return options;
}

export async function completePasskeyLogin(
  payload: unknown,
  origin: string,
  repo: AuthRepository = prismaAuthRepository,
): Promise<
  | { ok: true; user: AuthenticatedUser; sessionToken: string; expiresAt: Date }
  | { ok: false; error: "VALIDATION_ERROR" | "INVALID_CHALLENGE" | "VERIFICATION_FAILED" }
> {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "VALIDATION_ERROR" };
  }
  const body = payload as {
    response?: AuthenticationResponseJSON;
    challenge?: string;
  };
  if (!body.response || typeof body.challenge !== "string") {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const storedChallenge = await repo.consumeChallenge(
    body.challenge,
    LOGIN_PURPOSE,
    new Date(),
  );
  if (!storedChallenge) {
    return { ok: false, error: "INVALID_CHALLENGE" };
  }

  const passkey = await repo.findPasskeyByCredentialId(body.response.id);
  if (!passkey) {
    return { ok: false, error: "VERIFICATION_FAILED" };
  }

  const rpID = resolveRpIdFromOrigin(origin);
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: body.response,
      expectedChallenge: storedChallenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports: passkey.transports as AuthenticatorTransport[],
      },
    });
  } catch {
    return { ok: false, error: "VERIFICATION_FAILED" };
  }

  if (!verification.verified) {
    return { ok: false, error: "VERIFICATION_FAILED" };
  }

  const user = await repo.findUserById(passkey.userId);
  if (!user) {
    return { ok: false, error: "VERIFICATION_FAILED" };
  }

  await repo.updatePasskeyUsage(
    passkey.id,
    verification.authenticationInfo.newCounter,
    new Date(),
  );

  const session = await createSessionForExistingUser(user, repo);
  return { ok: true, ...session };
}
