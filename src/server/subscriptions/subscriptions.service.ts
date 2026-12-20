import {
  isCategorySlug,
  type CategorySlug,
} from "@/lib/document-filters";
import {
  pauseAllSubscriptionsSchema,
  upsertSubscriptionSchema,
  type AlertFrequencyValue,
} from "@/lib/subscription-schema";
import {
  prismaSubscriptionsRepository,
  type SubscriptionsRepository,
} from "./subscriptions.repository";

export interface TopicSubscriptionItem {
  slug: CategorySlug;
  documentCount: number;
  active: boolean;
  frequency: AlertFrequencyValue;
  paused: boolean;
}

export async function listTopicsForVisitor(
  repo: SubscriptionsRepository = prismaSubscriptionsRepository,
): Promise<TopicSubscriptionItem[]> {
  const rows = await repo.listPublicCategoryCounts();
  return rows
    .filter((row): row is { slug: CategorySlug; documentCount: number } =>
      isCategorySlug(row.slug),
    )
    .map((row) => ({
      slug: row.slug,
      documentCount: row.documentCount,
      active: false,
      frequency: "IMMEDIATE",
      paused: false,
    }));
}

export async function listTopicsForUser(
  userId: string,
  repo: SubscriptionsRepository = prismaSubscriptionsRepository,
): Promise<TopicSubscriptionItem[]> {
  const rows = await repo.listForUser(userId);
  return rows
    .filter((row) => isCategorySlug(row.slug))
    .map((row) => ({
      slug: row.slug as CategorySlug,
      documentCount: row.documentCount,
      active: row.subscription !== null,
      frequency: row.subscription?.frequency ?? "IMMEDIATE",
      paused: row.subscription?.paused ?? false,
    }));
}

export async function updateUserSubscription(
  userId: string,
  payload: unknown,
  repo: SubscriptionsRepository = prismaSubscriptionsRepository,
): Promise<{ ok: true; items: TopicSubscriptionItem[] } | { ok: false; error: "VALIDATION_ERROR" | "NOT_FOUND" }> {
  const parsed = upsertSubscriptionSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const category = await repo.findCategoryBySlug(parsed.data.categorySlug);
  if (!category) {
    return { ok: false, error: "NOT_FOUND" };
  }

  if (!parsed.data.active) {
    await repo.deleteForUser(userId, category.id);
  } else {
    const saved = await repo.upsertForUser({
      userId,
      categoryId: category.id,
      frequency: parsed.data.frequency ?? "IMMEDIATE",
      paused: parsed.data.paused ?? false,
    });
    // Al suscribirse por primera vez, añadimos los 2 documentos más recientes a su bandeja.
    if (saved.created && !(parsed.data.paused ?? false)) {
      await repo.seedRecentNotificationsForCategory(userId, category.id, 2);
    }
  }

  const items = await listTopicsForUser(userId, repo);
  return { ok: true, items };
}

export async function setAllUserSubscriptionsPaused(
  userId: string,
  payload: unknown,
  repo: SubscriptionsRepository = prismaSubscriptionsRepository,
): Promise<{ ok: true; items: TopicSubscriptionItem[] } | { ok: false; error: "VALIDATION_ERROR" }> {
  const parsed = pauseAllSubscriptionsSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  await repo.setAllPausedForUser(userId, parsed.data.paused);
  const items = await listTopicsForUser(userId, repo);
  return { ok: true, items };
}
