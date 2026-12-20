import { DocumentStatus } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import type { AlertFrequencyValue } from "@/lib/subscription-schema";

export interface CategoryWithSubscriptionRow {
  categoryId: string;
  slug: string;
  documentCount: number;
  subscription: {
    id: string;
    frequency: AlertFrequencyValue;
    paused: boolean;
  } | null;
}

export interface SubscriptionsRepository {
  listForUser(userId: string): Promise<CategoryWithSubscriptionRow[]>;
  listPublicCategoryCounts(): Promise<{ slug: string; documentCount: number }[]>;
  findCategoryBySlug(slug: string): Promise<{ id: string; slug: string } | null>;
  upsertForUser(data: {
    userId: string;
    categoryId: string;
    frequency: AlertFrequencyValue;
    paused: boolean;
  }): Promise<{ id: string; created: boolean }>;
  deleteForUser(userId: string, categoryId: string): Promise<boolean>;
  setAllPausedForUser(userId: string, paused: boolean): Promise<number>;
  seedRecentNotificationsForCategory(userId: string, categoryId: string, take: number): Promise<void>;
}

export const prismaSubscriptionsRepository: SubscriptionsRepository = {
  async listForUser(userId) {
    const db = getDb();
    const categories = await db.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        slug: true,
        _count: {
          select: { documents: { where: { status: DocumentStatus.PUBLISHED } } },
        },
        subscriptions: {
          where: { userId },
          select: { id: true, frequency: true, paused: true },
          take: 1,
        },
      },
    });

    return categories.map((cat) => {
      const sub = cat.subscriptions[0] ?? null;
      return {
        categoryId: cat.id,
        slug: cat.slug,
        documentCount: cat._count.documents,
        subscription: sub
          ? { id: sub.id, frequency: sub.frequency, paused: sub.paused }
          : null,
      };
    });
  },

  async listPublicCategoryCounts() {
    const db = getDb();
    const categories = await db.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        _count: {
          select: { documents: { where: { status: DocumentStatus.PUBLISHED } } },
        },
      },
    });
    return categories.map((cat) => ({
      slug: cat.slug,
      documentCount: cat._count.documents,
    }));
  },

  async findCategoryBySlug(slug) {
    const db = getDb();
    return db.category.findUnique({
      where: { slug },
      select: { id: true, slug: true },
    });
  },

  async upsertForUser(data) {
    const db = getDb();
    const existing = await db.subscription.findUnique({
      where: {
        userId_categoryId: {
          userId: data.userId,
          categoryId: data.categoryId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      await db.subscription.update({
        where: { id: existing.id },
        data: { frequency: data.frequency, paused: data.paused },
      });
      return { id: existing.id, created: false };
    }

    const created = await db.subscription.create({
      data,
      select: { id: true },
    });
    return { id: created.id, created: true };
  },

  async deleteForUser(userId, categoryId) {
    const db = getDb();
    const deleted = await db.subscription.deleteMany({
      where: { userId, categoryId },
    });
    return deleted.count > 0;
  },

  async setAllPausedForUser(userId, paused) {
    const db = getDb();
    const updated = await db.subscription.updateMany({
      where: { userId },
      data: { paused },
    });
    return updated.count;
  },

  async seedRecentNotificationsForCategory(userId, categoryId, take) {
    const db = getDb();
    const recentDocs = await db.document.findMany({
      where: { categoryId, status: DocumentStatus.PUBLISHED },
      orderBy: { publishedAt: "desc" },
      take,
      select: { id: true },
    });
    if (recentDocs.length === 0) return;

    await db.notification.createMany({
      data: recentDocs.map((doc) => ({
        userId,
        documentId: doc.id,
        sentAt: new Date(),
      })),
      skipDuplicates: true,
    });
  },
};
