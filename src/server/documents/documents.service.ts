import {
  CATEGORY_SLUGS,
  isCategorySlug,
  parseDocumentFilters,
  type CategorySlug,
} from "@/lib/document-filters";
import {
  prismaDocumentsRepository,
  type DocumentsRepository,
  type StoredPublicDocument,
} from "./documents.repository";
import type {
  HomeOverviewData,
  PublicDocumentItem,
  PublicDocumentListResult,
} from "./documents.types";

function toPublicDto(record: StoredPublicDocument): PublicDocumentItem {
  const categorySlug: CategorySlug = isCategorySlug(record.category.slug)
    ? record.category.slug
    : "plens";
  return {
    id: record.id,
    title: record.title,
    summary: record.summary,
    docType: record.docType,
    expedientCode: record.expedientCode,
    publishedAt: record.publishedAt.toISOString(),
    officialUrl: record.officialUrl,
    categorySlug,
    sourceName: record.source.name,
    sourceUrl: record.source.baseUrl,
  };
}

export async function listPublicDocuments(
  rawParams: Record<string, string | string[] | null | undefined>,
  repo: DocumentsRepository = prismaDocumentsRepository,
): Promise<PublicDocumentListResult> {
  const filters = parseDocumentFilters(rawParams);

  const publishedFrom = filters.des
    ? new Date(`${filters.des}T00:00:00.000Z`)
    : undefined;
  const publishedTo = filters.fins
    ? new Date(`${filters.fins}T23:59:59.999Z`)
    : undefined;

  const { items, total } = await repo.findPublished({
    q: filters.q || undefined,
    categorySlug: filters.categoria,
    publishedFrom,
    publishedTo,
    offset: filters.offset,
    limit: filters.limit,
  });

  const nextOffset = filters.offset + items.length;
  return {
    items: items.map(toPublicDto),
    total,
    hasMore: nextOffset < total,
    nextOffset,
  };
}

export async function getPublicDocumentById(
  id: string,
  repo: DocumentsRepository = prismaDocumentsRepository,
): Promise<PublicDocumentItem | null> {
  const cleaned = id.trim();
  if (!cleaned || cleaned.length > 80) return null;
  const record = await repo.findPublishedById(cleaned);
  return record ? toPublicDto(record) : null;
}

export async function listPublishedDocumentSitemapEntries(
  repo: DocumentsRepository = prismaDocumentsRepository,
): Promise<{ id: string; updatedAt: Date }[]> {
  return repo.findPublishedIds();
}

const OVERVIEW_LATEST_LIMIT = 5;

export async function getHomeOverviewData(
  repo: DocumentsRepository = prismaDocumentsRepository,
): Promise<HomeOverviewData> {
  const data = await repo.findOverviewStats(OVERVIEW_LATEST_LIMIT);
  const countsBySlug = new Map(
    data.categoryCounts.map((entry) => [entry.slug, entry.count]),
  );

  return {
    totalDocuments: data.totalDocuments,
    latestDocuments: data.latestDocuments.map(toPublicDto),
    categoryCounts: CATEGORY_SLUGS.map((slug) => ({
      slug,
      count: countsBySlug.get(slug) ?? 0,
    })),
    activeSources: data.activeSources,
  };
}
