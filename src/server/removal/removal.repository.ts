import { getDb } from "@/server/db";

export interface CreateRemovalData {
  clientRequestId: string;
  reference: string;
  expedient: string | null;
  reason: string;
  email: string | null;
}

export interface RemovalRepository {
  createIdempotent(
    data: CreateRemovalData,
  ): Promise<{ id: string; created: boolean }>;
}

export const prismaRemovalRepository: RemovalRepository = {
  async createIdempotent(data) {
    const db = getDb();
    const existing = await db.removalRequest.findUnique({
      where: { clientRequestId: data.clientRequestId },
      select: { id: true },
    });
    if (existing) {
      return { id: existing.id, created: false };
    }
    const created = await db.removalRequest.create({
      data,
      select: { id: true },
    });
    return { id: created.id, created: true };
  },
};
