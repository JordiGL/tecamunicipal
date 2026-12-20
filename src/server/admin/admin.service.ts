import {
  createAdminDocumentSchema,
  createAdminSourceSchema,
  updateAdminDocumentSchema,
  updateAdminSourceSchema,
  updateRemovalStatusSchema,
  type DocumentStatusValue,
  type RemovalStatusValue,
} from "@/lib/admin-schema";
import { isCategorySlug, type CategorySlug } from "@/lib/document-filters";
import { dispatchDocumentNotifications } from "@/server/notifications/notifications.service";
import {
  prismaAdminRepository,
  type AdminDocumentRow,
  type AdminRemovalRow,
  type AdminRepository,
  type AdminSourceRow,
} from "./admin.repository";

export interface AdminDocumentDto {
  id: string;
  title: string;
  summary: string;
  docType: string;
  expedientCode: string;
  publishedAt: string;
  officialUrl: string;
  status: DocumentStatusValue;
  categorySlug: CategorySlug;
  sourceId: string;
  sourceName: string;
}

export interface AdminSourceDto {
  id: string;
  slug: string;
  name: string;
  baseUrl: string;
  active: boolean;
  documentCount: number;
}

export interface AdminRemovalDto {
  id: string;
  reference: string;
  expedient: string | null;
  reason: string;
  email: string | null;
  status: RemovalStatusValue;
  createdAt: string;
}

function toDocDto(row: AdminDocumentRow): AdminDocumentDto {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    docType: row.docType,
    expedientCode: row.expedientCode,
    publishedAt: row.publishedAt.toISOString(),
    officialUrl: row.officialUrl,
    status: row.status,
    categorySlug: isCategorySlug(row.category.slug) ? row.category.slug : "plens",
    sourceId: row.source.id,
    sourceName: row.source.name,
  };
}

function toRemovalDto(row: AdminRemovalRow): AdminRemovalDto {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listAdminDocuments(
  repo: AdminRepository = prismaAdminRepository,
): Promise<AdminDocumentDto[]> {
  const rows = await repo.listDocuments();
  return rows.map(toDocDto);
}

export async function createAdminDocument(
  payload: unknown,
  repo: AdminRepository = prismaAdminRepository,
  notify: (documentId: string) => Promise<number> = dispatchDocumentNotifications,
): Promise<
  | { ok: true; document: AdminDocumentDto; notifiedCount: number }
  | { ok: false; error: "VALIDATION_ERROR" | "DUPLICATE_EXPEDIENT" | "INVALID_REFERENCE" }
> {
  const parsed = createAdminDocumentSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const [category, source, duplicate] = await Promise.all([
    repo.findCategoryBySlug(parsed.data.categorySlug),
    repo.findSourceById(parsed.data.sourceId),
    repo.findDocumentByExpedient(parsed.data.expedientCode),
  ]);

  if (!category || !source) {
    return { ok: false, error: "INVALID_REFERENCE" };
  }
  if (duplicate) {
    return { ok: false, error: "DUPLICATE_EXPEDIENT" };
  }

  const created = await repo.createDocument({
    title: parsed.data.title,
    summary: parsed.data.summary,
    docType: parsed.data.docType,
    expedientCode: parsed.data.expedientCode,
    publishedAt: new Date(`${parsed.data.publishedAt}T10:00:00.000Z`),
    officialUrl: parsed.data.officialUrl,
    categoryId: category.id,
    sourceId: source.id,
    status: parsed.data.status,
  });

  const notifiedCount =
    created.status === "PUBLISHED" && parsed.data.notifySubscribers
      ? await notify(created.id)
      : 0;

  return { ok: true, document: toDocDto(created), notifiedCount };
}

export async function updateAdminDocument(
  id: string,
  payload: unknown,
  repo: AdminRepository = prismaAdminRepository,
): Promise<
  | { ok: true; document: AdminDocumentDto }
  | { ok: false; error: "VALIDATION_ERROR" | "NOT_FOUND" | "INVALID_REFERENCE" }
> {
  const parsed = updateAdminDocumentSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  let categoryId: string | undefined;
  if (parsed.data.categorySlug) {
    const category = await repo.findCategoryBySlug(parsed.data.categorySlug);
    if (!category) return { ok: false, error: "INVALID_REFERENCE" };
    categoryId = category.id;
  }

  if (parsed.data.sourceId) {
    const source = await repo.findSourceById(parsed.data.sourceId);
    if (!source) return { ok: false, error: "INVALID_REFERENCE" };
  }

  const updated = await repo.updateDocument(id, {
    title: parsed.data.title,
    summary: parsed.data.summary,
    docType: parsed.data.docType,
    officialUrl: parsed.data.officialUrl,
    categoryId,
    sourceId: parsed.data.sourceId,
    status: parsed.data.status,
  });

  if (!updated) return { ok: false, error: "NOT_FOUND" };
  return { ok: true, document: toDocDto(updated) };
}

export async function listAdminSources(
  repo: AdminRepository = prismaAdminRepository,
): Promise<AdminSourceDto[]> {
  const rows: AdminSourceRow[] = await repo.listSources();
  return rows;
}

export async function createAdminSource(
  payload: unknown,
  repo: AdminRepository = prismaAdminRepository,
): Promise<
  | { ok: true; source: AdminSourceDto }
  | { ok: false; error: "VALIDATION_ERROR" | "DUPLICATE_SLUG" }
> {
  const parsed = createAdminSourceSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const existing = await repo.findSourceBySlug(parsed.data.slug);
  if (existing) {
    return { ok: false, error: "DUPLICATE_SLUG" };
  }

  const created = await repo.createSource(parsed.data);
  return { ok: true, source: created };
}

export async function updateAdminSource(
  id: string,
  payload: unknown,
  repo: AdminRepository = prismaAdminRepository,
): Promise<
  | { ok: true; source: AdminSourceDto }
  | { ok: false; error: "VALIDATION_ERROR" | "NOT_FOUND" }
> {
  const parsed = updateAdminSourceSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const updated = await repo.updateSource(id, parsed.data);
  if (!updated) return { ok: false, error: "NOT_FOUND" };
  return { ok: true, source: updated };
}

export async function listAdminRemovalRequests(
  repo: AdminRepository = prismaAdminRepository,
): Promise<AdminRemovalDto[]> {
  const rows = await repo.listRemovalRequests();
  return rows.map(toRemovalDto);
}

export async function updateAdminRemovalStatus(
  id: string,
  payload: unknown,
  repo: AdminRepository = prismaAdminRepository,
): Promise<
  | { ok: true; request: AdminRemovalDto }
  | { ok: false; error: "VALIDATION_ERROR" | "NOT_FOUND" }
> {
  const parsed = updateRemovalStatusSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION_ERROR" };
  }

  const updated = await repo.updateRemovalRequestStatus(id, parsed.data.status);
  if (!updated) return { ok: false, error: "NOT_FOUND" };
  return { ok: true, request: toRemovalDto(updated) };
}
