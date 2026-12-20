import { getDb } from "@/server/db";
import type { AppRole } from "./permissions";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: AppRole;
  locale: string;
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<AuthenticatedUser | null>;
  upsertUserByEmail(
    email: string,
    locale: string,
    role?: "MEMBER" | "ADMIN",
  ): Promise<AuthenticatedUser>;
  createMagicLinkToken(data: {
    tokenHash: string;
    email: string;
    userId: string | null;
    expiresAt: Date;
  }): Promise<void>;
  consumeMagicLinkToken(
    tokenHash: string,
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
}

function mapRole(role: "MEMBER" | "ADMIN"): AppRole {
  return role === "ADMIN" ? "admin" : "member";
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
    // Consumo atómico: evita doble uso concurrente del mismo enlace mágico.
    const updated = await db.magicLinkToken.updateMany({
      where: { id: record.id, usedAt: null },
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
};
