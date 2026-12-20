import { describe, expect, it, vi } from "vitest";
import {
  setAllUserSubscriptionsPaused,
  updateUserSubscription,
} from "./subscriptions.service";
import type { SubscriptionsRepository } from "./subscriptions.repository";

function makeSubRepo(overrides?: Partial<SubscriptionsRepository>): SubscriptionsRepository {
  return {
    listForUser: vi.fn().mockResolvedValue([
      {
        categoryId: "cat_1",
        slug: "plens",
        documentCount: 3,
        subscription: { id: "sub_1", frequency: "IMMEDIATE", paused: false },
      },
    ]),
    listPublicCategoryCounts: vi.fn().mockResolvedValue([]),
    findCategoryBySlug: vi.fn().mockResolvedValue({ id: "cat_1", slug: "plens" }),
    upsertForUser: vi.fn().mockResolvedValue({ id: "sub_1", created: true }),
    deleteForUser: vi.fn().mockResolvedValue(true),
    setAllPausedForUser: vi.fn().mockResolvedValue(1),
    seedRecentNotificationsForCategory: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("subscriptions.service", () => {
  it("activa una suscripción nueva y genera avisos iniciales recientes", async () => {
    const repo = makeSubRepo();
    const res = await updateUserSubscription(
      "user_1",
      { categorySlug: "plens", active: true, frequency: "DAILY" },
      repo,
    );

    expect(res.ok).toBe(true);
    expect(repo.upsertForUser).toHaveBeenCalledWith({
      userId: "user_1",
      categoryId: "cat_1",
      frequency: "DAILY",
      paused: false,
    });
    expect(repo.seedRecentNotificationsForCategory).toHaveBeenCalledWith("user_1", "cat_1", 2);
  });

  it("elimina suscripción al desactivar y rechaza payloads con campos no declarados", async () => {
    const repo = makeSubRepo();
    const bad = await updateUserSubscription(
      "user_1",
      { categorySlug: "plens", active: true, extra: 1 },
      repo,
    );
    expect(bad).toEqual({ ok: false, error: "VALIDATION_ERROR" });

    const off = await updateUserSubscription(
      "user_1",
      { categorySlug: "plens", active: false },
      repo,
    );
    expect(off.ok).toBe(true);
    expect(repo.deleteForUser).toHaveBeenCalledWith("user_1", "cat_1");

    const paused = await setAllUserSubscriptionsPaused("user_1", { paused: true }, repo);
    expect(paused.ok).toBe(true);
    expect(repo.setAllPausedForUser).toHaveBeenCalledWith("user_1", true);
  });
});
