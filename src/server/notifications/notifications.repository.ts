import { DocumentStatus } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

export interface StoredNotification {
  id: string;
  readAt: Date | null;
  createdAt: Date;
  document: {
    id: string;
    title: string;
    docType: string;
    expedientCode: string;
    publishedAt: Date;
    officialUrl: string;
    category: { slug: string };
    source: { name: string };
  };
}

export interface ImmediateAlertRecipient {
  email: string;
  locale: string;
  document: {
    id: string;
    title: string;
    summary: string;
    expedientCode: string;
    officialUrl: string;
  };
}

export interface NotificationsRepository {
  listForUser(
    userId: string,
    onlyUnread: boolean,
  ): Promise<{ items: StoredNotification[]; unreadCount: number; totalCount: number }>;
  countUnreadForUser(userId: string): Promise<number>;
  markReadForOwner(userId: string, notificationId: string, now: Date): Promise<boolean>;
  markAllReadForUser(userId: string, now: Date): Promise<number>;
  createForDocumentSubscribers(
    documentId: string,
  ): Promise<{ count: number; immediateRecipients: ImmediateAlertRecipient[] }>;
}

export const prismaNotificationsRepository: NotificationsRepository = {
  async listForUser(userId, onlyUnread) {
    const db = getDb();
    const baseWhere = {
      userId,
      document: { status: DocumentStatus.PUBLISHED },
    };

    const [items, unreadCount, totalCount] = await Promise.all([
      db.notification.findMany({
        where: onlyUnread ? { ...baseWhere, readAt: null } : baseWhere,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 50,
        select: {
          id: true,
          readAt: true,
          createdAt: true,
          document: {
            select: {
              id: true,
              title: true,
              docType: true,
              expedientCode: true,
              publishedAt: true,
              officialUrl: true,
              category: { select: { slug: true } },
              source: { select: { name: true } },
            },
          },
        },
      }),
      db.notification.count({ where: { ...baseWhere, readAt: null } }),
      db.notification.count({ where: baseWhere }),
    ]);

    return { items, unreadCount, totalCount };
  },

  async countUnreadForUser(userId) {
    const db = getDb();
    return db.notification.count({
      where: {
        userId,
        readAt: null,
        document: { status: DocumentStatus.PUBLISHED },
      },
    });
  },

  async markReadForOwner(userId, notificationId, now) {
    const db = getDb();
    // Filtra siempre por dueño: si es ajena o no existe, devuelve false -> 404.
    const existing = await db.notification.findFirst({
      where: { id: notificationId, userId },
      select: { id: true },
    });
    if (!existing) return false;

    await db.notification.updateMany({
      where: { id: notificationId, userId, readAt: null },
      data: { readAt: now },
    });
    return true;
  },

  async markAllReadForUser(userId, now) {
    const db = getDb();
    const updated = await db.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now },
    });
    return updated.count;
  },

  async createForDocumentSubscribers(documentId) {
    const db = getDb();
    const doc = await db.document.findFirst({
      where: { id: documentId, status: DocumentStatus.PUBLISHED },
      select: {
        id: true,
        categoryId: true,
        title: true,
        summary: true,
        expedientCode: true,
        officialUrl: true,
      },
    });
    if (!doc) return { count: 0, immediateRecipients: [] };

    const subscribers = await db.subscription.findMany({
      where: { categoryId: doc.categoryId, paused: false },
      select: {
        userId: true,
        frequency: true,
        user: { select: { email: true, locale: true } },
      },
    });
    if (subscribers.length === 0) return { count: 0, immediateRecipients: [] };

    const result = await db.notification.createMany({
      data: subscribers.map((sub) => ({
        userId: sub.userId,
        documentId: doc.id,
        sentAt: new Date(),
      })),
      skipDuplicates: true,
    });

    const immediateRecipients: ImmediateAlertRecipient[] = subscribers
      .filter((sub) => sub.frequency === "IMMEDIATE")
      .map((sub) => ({
        email: sub.user.email,
        locale: sub.user.locale,
        document: {
          id: doc.id,
          title: doc.title,
          summary: doc.summary,
          expedientCode: doc.expedientCode,
          officialUrl: doc.officialUrl,
        },
      }));

    return { count: result.count, immediateRecipients };
  },
};
