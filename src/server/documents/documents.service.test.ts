import { describe, expect, it, vi } from "vitest";
import {
  getHomeOverviewData,
  getPublicDocumentById,
  listPublicDocuments,
} from "./documents.service";
import type { DocumentsRepository, StoredPublicDocument } from "./documents.repository";

const SAMPLE_DOC: StoredPublicDocument = {
  id: "doc_1",
  title: "Ordre del dia del Ple",
  summary: "Resum net del ple.",
  docType: "Ordre del dia",
  expedientCode: "PLE-2026/0012",
  publishedAt: new Date("2026-12-18T09:00:00.000Z"),
  officialUrl: "https://seu.municipi-exemple.cat/plens/1",
  category: { slug: "plens" },
  source: { name: "Seu electrònica", baseUrl: "https://seu.municipi-exemple.cat" },
};

function makeRepo(overrides?: Partial<DocumentsRepository>): DocumentsRepository {
  return {
    findPublished: vi.fn().mockResolvedValue({ items: [SAMPLE_DOC], total: 3 }),
    findPublishedById: vi.fn().mockResolvedValue(SAMPLE_DOC),
    findPublishedIds: vi.fn().mockResolvedValue([]),
    findOverviewStats: vi.fn().mockResolvedValue({
      totalDocuments: 3,
      latestDocuments: [SAMPLE_DOC],
      categoryCounts: [{ slug: "plens", count: 3 }],
      activeSources: [
        {
          id: "src_1",
          name: "Seu electrònica",
          baseUrl: "https://seu.municipi-exemple.cat",
        },
      ],
    }),
    ...overrides,
  };
}

describe("documents.service", () => {
  it("normaliza filtros, mapea DTO público y calcula paginación hasMore", async () => {
    const repo = makeRepo();
    const result = await listPublicDocuments(
      { q: "ple", categoria: "plens", des: "2026-12-01", offset: "0", limit: "1" },
      repo,
    );

    expect(repo.findPublished).toHaveBeenCalledWith({
      q: "ple",
      categorySlug: "plens",
      publishedFrom: new Date("2026-12-01T00:00:00.000Z"),
      publishedTo: undefined,
      offset: 0,
      limit: 1,
    });
    expect(result.total).toBe(3);
    expect(result.hasMore).toBe(true);
    expect(result.nextOffset).toBe(1);
    expect(result.items[0]).toMatchObject({
      id: "doc_1",
      categorySlug: "plens",
      expedientCode: "PLE-2026/0012",
      sourceName: "Seu electrònica",
    });
  });

  it("rechaza IDs vacíos o excesivamente largos sin consultar la BD", async () => {
    const repo = makeRepo();
    expect(await getPublicDocumentById("   ", repo)).toBeNull();
    expect(await getPublicDocumentById("a".repeat(120), repo)).toBeNull();
    expect(repo.findPublishedById).not.toHaveBeenCalled();

    const found = await getPublicDocumentById("doc_1", repo);
    expect(found?.id).toBe("doc_1");
  });

  it("construye la vista general con todas las categorías ordenadas y fuentes activas", async () => {
    const repo = makeRepo();
    const overview = await getHomeOverviewData(repo);

    expect(overview.totalDocuments).toBe(3);
    expect(overview.latestDocuments).toHaveLength(1);
    expect(overview.categoryCounts).toHaveLength(5);
    expect(overview.categoryCounts[0]).toEqual({ slug: "plens", count: 3 });
    expect(overview.categoryCounts[1]).toEqual({ slug: "ordenances", count: 0 });
    expect(overview.activeSources).toHaveLength(1);
  });
});
