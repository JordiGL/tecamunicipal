import { z } from "zod";

export const magicLinkRequestSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    locale: z.string().trim().min(2).max(5).optional(),
  })
  .strict();

export type MagicLinkRequestInput = z.infer<typeof magicLinkRequestSchema>;
