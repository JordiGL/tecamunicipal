import { DocumentStatus, type Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import type { CategorySlug } from "@/lib/document-filters";

export interface DocumentQueryCriteria {
  q?: string;
  categorySlug?: CategorySlug;
  publishedFrom?: Date;
  publishedTo?: Date;
  offset: number;
  limit: number;
}

export interface StoredPublicDocument {
  id: string;
  title: string;
  summary: string;
  docType: string;
  expedientCode: string;
  publishedAt: Date;
  officialUrl: string;
  category: { slug: string };
  source: { name: string; baseUrl: string };
}

export interface StoredOverviewData {
  totalDocuments: number;
  latestDocuments: StoredPublicDocument[];
  categoryCounts: { slug: string; count: number }[];
  activeSources: { id: string; name: string; baseUrl: string }[];
}

export interface DocumentsRepository {
  findPublished(
    criteria: DocumentQueryCriteria,
  ): Promise<{ items: StoredPublicDocument[]; total: number }>;
  findPublishedById(id: string): Promise<StoredPublicDocument | null>;
  findPublishedIds(): Promise<{ id: string; updatedAt: Date }[]>;
  findOverviewStats(latestLimit: number): Promise<StoredOverviewData>;
}

const PUBLIC_SELECT = {
  id: true,
  title: true,
  summary: true,
  docType: true,
  expedientCode: true,
  publishedAt: true,
  officialUrl: true,
  category: { select: { slug: true } },
  source: { select: { name: true, baseUrl: true } },
} satisfies Prisma.DocumentSelect;

export const prismaDocumentsRepository: DocumentsRepository = {
  async findPublished(criteria) {
    const db = getDb();
    const where: Prisma.DocumentWhereInput = {
      status: DocumentStatus.PUBLISHED,
    };

    if (criteria.categorySlug) {
      where.category = { slug: criteria.categorySlug };
    }

    if (criteria.q) {
      where.OR = [
        { title: { contains: criteria.q, mode: "insensitive" } },
        { summary: { contains: criteria.q, mode: "insensitive" } },
        { docType: { contains: criteria.q, mode: "insensitive" } },
        { expedientCode: { contains: criteria.q, mode: "insensitive" } },
      ];
    }

    if (criteria.publishedFrom || criteria.publishedTo) {
      where.publishedAt = {
        ...(criteria.publishedFrom ? { gte: criteria.publishedFrom } : {}),
        ...(criteria.publishedTo ? { lte: criteria.publishedTo } : {}),
      };
    }

    const [items, total] = await Promise.all([
      db.document.findMany({
        where,
        select: PUBLIC_SELECT,
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        skip: criteria.offset,
        take: criteria.limit,
      }),
      db.document.count({ where }),
    ]);

    return { items, total };
  },

  async findPublishedById(id) {
    const db = getDb();
    return db.document.findFirst({
      where: { id, status: DocumentStatus.PUBLISHED },
      select: PUBLIC_SELECT,
    });
  },

  async findPublishedIds() {
    const db = getDb();
    return db.document.findMany({
      where: { status: DocumentStatus.PUBLISHED },
      select: { id: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
      take: 1000,
    });
  },

  async findOverviewStats(latestLimit) {
    const db = getDb();
    const [latestDocuments, totalDocuments, categories, activeSources] =
      await Promise.all([
        db.document.findMany({
          where: { status: DocumentStatus.PUBLISHED },
          select: PUBLIC_SELECT,
          orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
          take: latestLimit,
        }),
        db.document.count({ where: { status: DocumentStatus.PUBLISHED } }),
        db.category.findMany({
          select: {
            slug: true,
            _count: {
              select: {
                documents: { where: { status: DocumentStatus.PUBLISHED } },
              },
            },
          },
        }),
        db.source.findMany({
          where: { active: true },
          select: { id: true, name: true, baseUrl: true },
          orderBy: { name: "asc" },
        }),
      ]);

    return {
      totalDocuments,
      latestDocuments,
      categoryCounts: categories.map((cat) => ({
        slug: cat.slug,
        count: cat._count.documents,
      })),
      activeSources,
    };
  },
};
