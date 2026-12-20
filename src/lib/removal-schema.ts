import { z } from "zod";

export const removalRequestSchema = z
  .object({
    reference: z.string().trim().min(4).max(500),
    expedient: z.string().trim().max(40).optional().or(z.literal("")),
    reason: z.string().trim().min(10).max(2000),
    email: z.string().trim().email().optional().or(z.literal("")),
  })
  .strict();

export const removalRequestApiSchema = removalRequestSchema
  .extend({
    clientRequestId: z.string().trim().min(8).max(80),
  })
  .strict();

export type RemovalRequestInput = z.infer<typeof removalRequestSchema>;
export type RemovalRequestApiInput = z.infer<typeof removalRequestApiSchema>;
