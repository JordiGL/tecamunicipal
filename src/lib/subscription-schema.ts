import { z } from "zod";
import { CATEGORY_SLUGS } from "./document-filters";

export const ALERT_FREQUENCIES = ["IMMEDIATE", "DAILY", "WEEKLY"] as const;
export type AlertFrequencyValue = (typeof ALERT_FREQUENCIES)[number];

export const upsertSubscriptionSchema = z
  .object({
    categorySlug: z.enum(CATEGORY_SLUGS),
    active: z.boolean(),
    frequency: z.enum(ALERT_FREQUENCIES).optional(),
    paused: z.boolean().optional(),
  })
  .strict();

export const pauseAllSubscriptionsSchema = z
  .object({
    paused: z.boolean(),
  })
  .strict();

export type UpsertSubscriptionInput = z.infer<typeof upsertSubscriptionSchema>;
export type PauseAllSubscriptionsInput = z.infer<typeof pauseAllSubscriptionsSchema>;
