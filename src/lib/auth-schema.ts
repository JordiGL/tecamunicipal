import { z } from "zod";

export const magicLinkRequestSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    locale: z.string().trim().min(2).max(5).optional(),
  })
  .strict();

export const verifyEmailCodeSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/),
    locale: z.string().trim().min(2).max(5).optional(),
  })
  .strict();

export const passkeyRegisterOptionsSchema = z
  .object({
    deviceName: z.string().trim().min(1).max(80).optional(),
  })
  .strict();

export const passkeyLoginOptionsSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254).optional(),
  })
  .strict();

export type MagicLinkRequestInput = z.infer<typeof magicLinkRequestSchema>;
export type VerifyEmailCodeInput = z.infer<typeof verifyEmailCodeSchema>;
