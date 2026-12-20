import { describe, expect, it, vi } from "vitest";
import {
  listUserNotifications,
  markAllUserNotificationsRead,
  markUserNotificationRead,
} from "./notifications.service";
import type { NotificationsRepository } from "./notifications.repository";

function makeNotifRepo(overrides?: Partial<NotificationsRepository>): NotificationsRepository {
  return {
    listForUser: vi.fn().mockResolvedValue({
      items: [
        {
          id: "n_1",
          readAt: null,
          createdAt: new Date("2026-12-18T10:00:00.000Z"),
          document: {
            id: "doc_1",
            title: "Ordre del dia del Ple",
            docType: "Ordre del dia",
            expedientCode: "PLE-2026/0012",
            publishedAt: new Date("2026-12-18T09:00:00.000Z"),
            officialUrl: "https://seu.municipi-exemple.cat/plens/1",
            category: { slug: "plens" },
            source: { name: "Seu electrònica" },
          },
        },
      ],
      unreadCount: 1,
      totalCount: 1,
    }),
    countUnreadForUser: vi.fn().mockResolvedValue(1),
    markReadForOwner: vi.fn().mockResolvedValue(true),
    markAllReadForUser: vi.fn().mockResolvedValue(1),
    createForDocumentSubscribers: vi
      .fn()
      .mockResolvedValue({ count: 2, immediateRecipients: [] }),
    ...overrides,
  };
}

describe("notifications.service", () => {
  it("lista avisos mapeando estado leído/no leído y filtra por dueño al marcar", async () => {
    const repo = makeNotifRepo();
    const list = await listUserNotifications("user_1", "unread", repo);
    expect(repo.listForUser).toHaveBeenCalledWith("user_1", true);
    expect(list.unreadCount).toBe(1);
    expect(list.items[0]?.read).toBe(false);

    expect(await markUserNotificationRead("user_1", "n_1", repo)).toBe(true);
    expect(await markUserNotificationRead("user_1", "   ", repo)).toBe(false);

    const otherOwnerRepo = makeNotifRepo({
      markReadForOwner: vi.fn().mockResolvedValue(false),
    });
    expect(await markUserNotificationRead("user_2", "n_1", otherOwnerRepo)).toBe(false);
    expect(await markAllUserNotificationsRead("user_1", repo)).toBe(1);
  });
});
