import { z } from "zod";
import { CATEGORY_SLUGS } from "./document-filters";

export const DOCUMENT_STATUSES = ["PUBLISHED", "HIDDEN", "REMOVED"] as const;
export type DocumentStatusValue = (typeof DOCUMENT_STATUSES)[number];

export const REMOVAL_STATUSES = ["PENDING", "RESOLVED", "REJECTED"] as const;
export type RemovalStatusValue = (typeof REMOVAL_STATUSES)[number];

const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (value) => value.startsWith("https://") || value.startsWith("http://"),
    "HTTP_URL_REQUIRED",
  );

export const createAdminDocumentSchema = z
  .object({
    title: z.string().trim().min(5).max(240),
    summary: z.string().trim().min(10).max(1000),
    docType: z.string().trim().min(2).max(80),
    expedientCode: z.string().trim().min(3).max(40),
    publishedAt: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    officialUrl: httpUrlSchema,
    categorySlug: z.enum(CATEGORY_SLUGS),
    sourceId: z.string().trim().min(1).max(80),
    status: z.enum(DOCUMENT_STATUSES).default("PUBLISHED"),
    notifySubscribers: z.boolean().default(true),
  })
  .strict();

export const updateAdminDocumentSchema = z
  .object({
    title: z.string().trim().min(5).max(240).optional(),
    summary: z.string().trim().min(10).max(1000).optional(),
    docType: z.string().trim().min(2).max(80).optional(),
    officialUrl: httpUrlSchema.optional(),
    categorySlug: z.enum(CATEGORY_SLUGS).optional(),
    sourceId: z.string().trim().min(1).max(80).optional(),
    status: z.enum(DOCUMENT_STATUSES).optional(),
  })
  .strict();

export const createAdminSourceSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2)
      .max(60)
      .regex(/^[a-z0-9-]+$/),
    name: z.string().trim().min(3).max(120),
    baseUrl: httpUrlSchema,
  })
  .strict();

export const updateAdminSourceSchema = z
  .object({
    name: z.string().trim().min(3).max(120).optional(),
    baseUrl: httpUrlSchema.optional(),
    active: z.boolean().optional(),
  })
  .strict();

export const updateRemovalStatusSchema = z
  .object({
    status: z.enum(REMOVAL_STATUSES),
  })
  .strict();
