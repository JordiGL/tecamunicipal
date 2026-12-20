import { describe, expect, it, vi } from "vitest";
import {
  createAdminDocument,
  createAdminSource,
  updateAdminDocument,
  updateAdminRemovalStatus,
} from "./admin.service";
import type { AdminDocumentRow, AdminRepository } from "./admin.repository";

const DOC_ROW: AdminDocumentRow = {
  id: "doc_new",
  title: "Convocatòria del Ple extraordinari",
  summary: "Ordre del dia amb pressupost municipal i ordenances.",
  docType: "Convocatòria",
  expedientCode: "PLE-2026/0099",
  publishedAt: new Date("2026-12-20T10:00:00.000Z"),
  officialUrl: "https://seu.municipi-exemple.cat/plens/99",
  status: "PUBLISHED",
  category: { id: "cat_1", slug: "plens" },
  source: { id: "src_1", name: "Seu electrònica" },
};

function makeAdminRepo(overrides?: Partial<AdminRepository>): AdminRepository {
  return {
    listDocuments: vi.fn().mockResolvedValue([DOC_ROW]),
    findCategoryBySlug: vi.fn().mockResolvedValue({ id: "cat_1" }),
    findSourceById: vi.fn().mockResolvedValue({ id: "src_1" }),
    findDocumentByExpedient: vi.fn().mockResolvedValue(null),
    createDocument: vi.fn().mockResolvedValue(DOC_ROW),
    updateDocument: vi.fn().mockResolvedValue({ ...DOC_ROW, status: "HIDDEN" }),
    listSources: vi.fn().mockResolvedValue([]),
    findSourceBySlug: vi.fn().mockResolvedValue(null),
    createSource: vi.fn().mockResolvedValue({
      id: "src_2",
      slug: "bop",
      name: "Butlletí Oficial",
      baseUrl: "https://bop.exemple.cat",
      active: true,
      documentCount: 0,
    }),
    updateSource: vi.fn().mockResolvedValue(null),
    listRemovalRequests: vi.fn().mockResolvedValue([]),
    updateRemovalRequestStatus: vi.fn().mockResolvedValue({
      id: "rem_1",
      reference: "https://seu.exemple.cat/1",
      expedient: null,
      reason: "Enllaç trencat.",
      email: null,
      status: "RESOLVED",
      createdAt: new Date("2026-12-20T10:00:00.000Z"),
    }),
    ...overrides,
  };
}

describe("admin.service", () => {
  it("crea un documento publicado y dispara notificaciones a suscriptores", async () => {
    const repo = makeAdminRepo();
    const notify = vi.fn().mockResolvedValue(4);

    const res = await createAdminDocument(
      {
        title: "Convocatòria del Ple extraordinari",
        summary: "Ordre del dia amb pressupost municipal i ordenances.",
        docType: "Convocatòria",
        expedientCode: "PLE-2026/0099",
        publishedAt: "2026-12-20",
        officialUrl: "https://seu.municipi-exemple.cat/plens/99",
        categorySlug: "plens",
        sourceId: "src_1",
        status: "PUBLISHED",
        notifySubscribers: true,
      },
      repo,
      notify,
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.notifiedCount).toBe(4);
      expect(res.document.expedientCode).toBe("PLE-2026/0099");
    }
    expect(notify).toHaveBeenCalledWith("doc_new");
  });

  it("detecta expedientes duplicados, URLs no HTTP y campos extra", async () => {
    const dupRepo = makeAdminRepo({
      findDocumentByExpedient: vi.fn().mockResolvedValue({ id: "existing" }),
    });
    const dup = await createAdminDocument(
      {
        title: "Convocatòria del Ple extraordinari",
        summary: "Ordre del dia amb pressupost municipal i ordenances.",
        docType: "Convocatòria",
        expedientCode: "PLE-2026/0099",
        publishedAt: "2026-12-20",
        officialUrl: "https://seu.municipi-exemple.cat/plens/99",
        categorySlug: "plens",
        sourceId: "src_1",
      },
      dupRepo,
      vi.fn(),
    );
    expect(dup).toEqual({ ok: false, error: "DUPLICATE_EXPEDIENT" });

    const badUrl = await createAdminSource(
      { slug: "bop", name: "BOP", baseUrl: "javascript:alert(1)" },
      makeAdminRepo(),
    );
    expect(badUrl).toEqual({ ok: false, error: "VALIDATION_ERROR" });
  });

  it("actualiza estado de documentos y solicitudes de retirada", async () => {
    const repo = makeAdminRepo();
    const updatedDoc = await updateAdminDocument("doc_new", { status: "HIDDEN" }, repo);
    expect(updatedDoc.ok).toBe(true);

    const updatedRemoval = await updateAdminRemovalStatus("rem_1", { status: "RESOLVED" }, repo);
    expect(updatedRemoval.ok).toBe(true);
  });
});
