import { isCategorySlug, type CategorySlug } from "@/lib/document-filters";
import {
  isMailerConfigured,
  sendNewDocumentAlertEmail,
} from "@/server/mail/mailer";
import {
  prismaNotificationsRepository,
  type NotificationsRepository,
} from "./notifications.repository";

export interface NotificationItemDto {
  id: string;
  read: boolean;
  createdAt: string;
  document: {
    id: string;
    title: string;
    docType: string;
    expedientCode: string;
    publishedAt: string;
    officialUrl: string;
    categorySlug: CategorySlug;
    sourceName: string;
  };
}

export interface NotificationsListDto {
  items: NotificationItemDto[];
  unreadCount: number;
  totalCount: number;
}

export async function listUserNotifications(
  userId: string,
  filter: "all" | "unread" = "all",
  repo: NotificationsRepository = prismaNotificationsRepository,
): Promise<NotificationsListDto> {
  const { items, unreadCount, totalCount } = await repo.listForUser(
    userId,
    filter === "unread",
  );

  return {
    items: items.map((item) => ({
      id: item.id,
      read: item.readAt !== null,
      createdAt: item.createdAt.toISOString(),
      document: {
        id: item.document.id,
        title: item.document.title,
        docType: item.document.docType,
        expedientCode: item.document.expedientCode,
        publishedAt: item.document.publishedAt.toISOString(),
        officialUrl: item.document.officialUrl,
        categorySlug: isCategorySlug(item.document.category.slug)
          ? item.document.category.slug
          : "plens",
        sourceName: item.document.source.name,
      },
    })),
    unreadCount,
    totalCount,
  };
}

export async function getUnreadNotificationsCount(
  userId: string,
  repo: NotificationsRepository = prismaNotificationsRepository,
): Promise<number> {
  return repo.countUnreadForUser(userId);
}

export async function markUserNotificationRead(
  userId: string,
  notificationId: string,
  repo: NotificationsRepository = prismaNotificationsRepository,
): Promise<boolean> {
  const cleaned = notificationId.trim();
  if (!cleaned || cleaned.length > 80) return false;
  return repo.markReadForOwner(userId, cleaned, new Date());
}

export async function markAllUserNotificationsRead(
  userId: string,
  repo: NotificationsRepository = prismaNotificationsRepository,
): Promise<number> {
  return repo.markAllReadForUser(userId, new Date());
}

export async function dispatchDocumentNotifications(
  documentId: string,
  repo: NotificationsRepository = prismaNotificationsRepository,
): Promise<number> {
  const { count, immediateRecipients } =
    await repo.createForDocumentSubscribers(documentId);

  if (count > 0 && immediateRecipients.length > 0 && isMailerConfigured()) {
    await Promise.allSettled(
      immediateRecipients.map((recipient) =>
        sendNewDocumentAlertEmail({
          to: recipient.email,
          locale: recipient.locale,
          document: recipient.document,
        }),
      ),
    );
  }

  return count;
}
