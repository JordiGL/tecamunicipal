import { getDb } from "@/server/db";
import type { AppRole } from "./permissions";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: AppRole;
  locale: string;
}

export interface StoredPasskey {
  id: string;
  credentialId: string;
  publicKey: Uint8Array;
  counter: number;
  transports: string[];
  deviceName: string;
  userId: string;
  lastUsedAt: Date | null;
  createdAt: Date;
}

export interface StoredChallenge {
  id: string;
  challenge: string;
  purpose: string;
  codeVerifier: string | null;
  userId: string | null;
  locale: string;
  expiresAt: Date;
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<AuthenticatedUser | null>;
  findUserById(userId: string): Promise<AuthenticatedUser | null>;
  upsertUserByEmail(
    email: string,
    locale: string,
    role?: "MEMBER" | "ADMIN",
  ): Promise<AuthenticatedUser>;
  createMagicLinkToken(data: {
    tokenHash: string;
    codeHash: string;
    email: string;
    userId: string | null;
    expiresAt: Date;
  }): Promise<void>;
  consumeMagicLinkToken(
    tokenHash: string,
    now: Date,
  ): Promise<{ email: string } | null>;
  verifyAndConsumeEmailCode(
    email: string,
    codeHash: string,
    maxAttempts: number,
    now: Date,
  ): Promise<{ email: string } | null>;
  createSession(data: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
  }): Promise<void>;
  findValidSessionUser(
    tokenHash: string,
    now: Date,
  ): Promise<AuthenticatedUser | null>;
  revokeAllUserSessions(userId: string, now: Date): Promise<void>;
  deleteUserById(userId: string): Promise<boolean>;

  // Challenges (WebAuthn & Google OAuth PKCE/state)
  createChallenge(data: {
    challenge: string;
    purpose: string;
    codeVerifier?: string | null;
    userId?: string | null;
    locale?: string;
    expiresAt: Date;
  }): Promise<void>;
  consumeChallenge(
    challenge: string,
    purpose: string,
    now: Date,
  ): Promise<StoredChallenge | null>;

  // Passkeys
  listPasskeysByUser(userId: string): Promise<StoredPasskey[]>;
  findPasskeyByCredentialId(credentialId: string): Promise<StoredPasskey | null>;
  createPasskey(data: {
    credentialId: string;
    publicKey: Uint8Array;
    counter: number;
    transports: string[];
    deviceName: string;
    userId: string;
  }): Promise<StoredPasskey>;
  updatePasskeyUsage(id: string, counter: number, now: Date): Promise<void>;
  deletePasskeyForOwner(userId: string, passkeyId: string): Promise<boolean>;
}

function mapRole(role: "MEMBER" | "ADMIN"): AppRole {
  return role === "ADMIN" ? "admin" : "member";
}

function mapPasskey(row: {
  id: string;
  credentialId: string;
  publicKey: Uint8Array;
  counter: bigint;
  transports: string[];
  deviceName: string;
  userId: string;
  lastUsedAt: Date | null;
  createdAt: Date;
}): StoredPasskey {
  return {
    ...row,
    publicKey: new Uint8Array(row.publicKey),
    counter: Number(row.counter),
  };
}

export const prismaAuthRepository: AuthRepository = {
  async findUserByEmail(email) {
    const db = getDb();
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, locale: true },
    });
    if (!user) return null;
    return { ...user, role: mapRole(user.role) };
  },

  async findUserById(userId) {
    const db = getDb();
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, locale: true },
    });
    if (!user) return null;
    return { ...user, role: mapRole(user.role) };
  },

  async upsertUserByEmail(email, locale, role) {
    const db = getDb();
    const user = await db.user.upsert({
      where: { email },
      update: role ? { role } : {},
      create: { email, locale, role: role ?? "MEMBER" },
      select: { id: true, email: true, role: true, locale: true },
    });
    return { ...user, role: mapRole(user.role) };
  },

  async createMagicLinkToken(data) {
    const db = getDb();
    await db.magicLinkToken.create({ data });
  },

  async consumeMagicLinkToken(tokenHash, now) {
    const db = getDb();
    const record = await db.magicLinkToken.findUnique({
      where: { tokenHash },
      select: { id: true, email: true, usedAt: true, expiresAt: true },
    });
    if (!record || record.usedAt !== null || record.expiresAt <= now) {
      return null;
    }
    const updated = await db.magicLinkToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    });
    if (updated.count !== 1) return null;
    return { email: record.email };
  },

  async verifyAndConsumeEmailCode(email, codeHash, maxAttempts, now) {
    const db = getDb();
    const record = await db.magicLinkToken.findFirst({
      where: {
        email,
        usedAt: null,
        expiresAt: { gt: now },
        codeHash: { not: null },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, codeHash: true, attempts: true },
    });

    if (!record || record.attempts >= maxAttempts) {
      return null;
    }

    if (record.codeHash !== codeHash) {
      await db.magicLinkToken.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return null;
    }

    const updated = await db.magicLinkToken.updateMany({
      where: { id: record.id, usedAt: null, attempts: { lt: maxAttempts } },
      data: { usedAt: now },
    });
    if (updated.count !== 1) return null;
    return { email: record.email };
  },

  async createSession(data) {
    const db = getDb();
    await db.session.create({ data });
  },

  async findValidSessionUser(tokenHash, now) {
    const db = getDb();
    const session = await db.session.findUnique({
      where: { tokenHash },
      select: {
        revokedAt: true,
        expiresAt: true,
        user: { select: { id: true, email: true, role: true, locale: true } },
      },
    });
    if (!session || session.revokedAt !== null || session.expiresAt <= now) {
      return null;
    }
    return { ...session.user, role: mapRole(session.user.role) };
  },

  async revokeAllUserSessions(userId, now) {
    const db = getDb();
    await db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  },

  async deleteUserById(userId) {
    const db = getDb();
    const deleted = await db.user.deleteMany({ where: { id: userId } });
    return deleted.count === 1;
  },

  async createChallenge(data) {
    const db = getDb();
    await db.authChallenge.create({
      data: {
        challenge: data.challenge,
        purpose: data.purpose,
        codeVerifier: data.codeVerifier ?? null,
        userId: data.userId ?? null,
        locale: data.locale ?? "ca",
        expiresAt: data.expiresAt,
      },
    });
  },

  async consumeChallenge(challenge, purpose, now) {
    const db = getDb();
    const record = await db.authChallenge.findUnique({
      where: { challenge },
    });
    if (!record || record.purpose !== purpose || record.expiresAt <= now) {
      return null;
    }
    const deleted = await db.authChallenge.deleteMany({
      where: { id: record.id },
    });
    if (deleted.count !== 1) return null;
    return record;
  },

  async listPasskeysByUser(userId) {
    const db = getDb();
    const rows = await db.passkeyCredential.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapPasskey);
  },

  async findPasskeyByCredentialId(credentialId) {
    const db = getDb();
    const row = await db.passkeyCredential.findUnique({
      where: { credentialId },
    });
    return row ? mapPasskey(row) : null;
  },

  async createPasskey(data) {
    const db = getDb();
    const row = await db.passkeyCredential.create({
      data: {
        credentialId: data.credentialId,
        publicKey: Buffer.from(data.publicKey),
        counter: BigInt(data.counter),
        transports: data.transports,
        deviceName: data.deviceName,
        userId: data.userId,
      },
    });
    return mapPasskey(row);
  },

  async updatePasskeyUsage(id, counter, now) {
    const db = getDb();
    await db.passkeyCredential.update({
      where: { id },
      data: { counter: BigInt(counter), lastUsedAt: now },
    });
  },

  async deletePasskeyForOwner(userId, passkeyId) {
    const db = getDb();
    const deleted = await db.passkeyCredential.deleteMany({
      where: { id: passkeyId, userId },
    });
    return deleted.count === 1;
  },
};
