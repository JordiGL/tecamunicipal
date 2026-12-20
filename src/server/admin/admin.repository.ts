import { getDb } from "@/server/db";
import type {
  DocumentStatusValue,
  RemovalStatusValue,
} from "@/lib/admin-schema";

export interface AdminDocumentRow {
  id: string;
  title: string;
  summary: string;
  docType: string;
  expedientCode: string;
  publishedAt: Date;
  officialUrl: string;
  status: DocumentStatusValue;
  category: { id: string; slug: string };
  source: { id: string; name: string };
}

export interface AdminSourceRow {
  id: string;
  slug: string;
  name: string;
  baseUrl: string;
  active: boolean;
  documentCount: number;
}

export interface AdminRemovalRow {
  id: string;
  reference: string;
  expedient: string | null;
  reason: string;
  email: string | null;
  status: RemovalStatusValue;
  createdAt: Date;
}

export interface AdminRepository {
  listDocuments(): Promise<AdminDocumentRow[]>;
  findCategoryBySlug(slug: string): Promise<{ id: string } | null>;
  findSourceById(id: string): Promise<{ id: string } | null>;
  findDocumentByExpedient(expedientCode: string): Promise<{ id: string } | null>;
  createDocument(data: {
    title: string;
    summary: string;
    docType: string;
    expedientCode: string;
    publishedAt: Date;
    officialUrl: string;
    categoryId: string;
    sourceId: string;
    status: DocumentStatusValue;
  }): Promise<AdminDocumentRow>;
  updateDocument(
    id: string,
    data: {
      title?: string;
      summary?: string;
      docType?: string;
      officialUrl?: string;
      categoryId?: string;
      sourceId?: string;
      status?: DocumentStatusValue;
    },
  ): Promise<AdminDocumentRow | null>;
  listSources(): Promise<AdminSourceRow[]>;
  findSourceBySlug(slug: string): Promise<{ id: string } | null>;
  createSource(data: {
    slug: string;
    name: string;
    baseUrl: string;
  }): Promise<AdminSourceRow>;
  updateSource(
    id: string,
    data: { name?: string; baseUrl?: string; active?: boolean },
  ): Promise<AdminSourceRow | null>;
  listRemovalRequests(): Promise<AdminRemovalRow[]>;
  updateRemovalRequestStatus(
    id: string,
    status: RemovalStatusValue,
  ): Promise<AdminRemovalRow | null>;
}

const ADMIN_DOC_SELECT = {
  id: true,
  title: true,
  summary: true,
  docType: true,
  expedientCode: true,
  publishedAt: true,
  officialUrl: true,
  status: true,
  category: { select: { id: true, slug: true } },
  source: { select: { id: true, name: true } },
} as const;

export const prismaAdminRepository: AdminRepository = {
  async listDocuments() {
    const db = getDb();
    return db.document.findMany({
      select: ADMIN_DOC_SELECT,
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      take: 100,
    });
  },

  async findCategoryBySlug(slug) {
    const db = getDb();
    return db.category.findUnique({ where: { slug }, select: { id: true } });
  },

  async findSourceById(id) {
    const db = getDb();
    return db.source.findUnique({ where: { id }, select: { id: true } });
  },

  async findDocumentByExpedient(expedientCode) {
    const db = getDb();
    return db.document.findUnique({
      where: { expedientCode },
      select: { id: true },
    });
  },

  async createDocument(data) {
    const db = getDb();
    return db.document.create({
      data,
      select: ADMIN_DOC_SELECT,
    });
  },

  async updateDocument(id, data) {
    const db = getDb();
    const existing = await db.document.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) return null;
    return db.document.update({
      where: { id },
      data,
      select: ADMIN_DOC_SELECT,
    });
  },

  async listSources() {
    const db = getDb();
    const rows = await db.source.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        baseUrl: true,
        active: true,
        _count: { select: { documents: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      baseUrl: row.baseUrl,
      active: row.active,
      documentCount: row._count.documents,
    }));
  },

  async findSourceBySlug(slug) {
    const db = getDb();
    return db.source.findUnique({ where: { slug }, select: { id: true } });
  },

  async createSource(data) {
    const db = getDb();
    const row = await db.source.create({
      data,
      select: {
        id: true,
        slug: true,
        name: true,
        baseUrl: true,
        active: true,
      },
    });
    return { ...row, documentCount: 0 };
  },

  async updateSource(id, data) {
    const db = getDb();
    const existing = await db.source.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) return null;
    const row = await db.source.update({
      where: { id },
      data,
      select: {
        id: true,
        slug: true,
        name: true,
        baseUrl: true,
        active: true,
        _count: { select: { documents: true } },
      },
    });
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      baseUrl: row.baseUrl,
      active: row.active,
      documentCount: row._count.documents,
    };
  },

  async listRemovalRequests() {
    const db = getDb();
    return db.removalRequest.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      select: {
        id: true,
        reference: true,
        expedient: true,
        reason: true,
        email: true,
        status: true,
        createdAt: true,
      },
    });
  },

  async updateRemovalRequestStatus(id, status) {
    const db = getDb();
    const existing = await db.removalRequest.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) return null;
    return db.removalRequest.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        reference: true,
        expedient: true,
        reason: true,
        email: true,
        status: true,
        createdAt: true,
      },
    });
  },
};
