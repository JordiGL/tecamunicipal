import { removalRequestApiSchema } from "@/lib/removal-schema";
import {
  prismaRemovalRepository,
  type RemovalRepository,
} from "./removal.repository";

export type RemovalServiceResult =
  | { ok: true; id: string; created: boolean }
  | { ok: false; fieldErrors: Partial<Record<"reference" | "reason" | "email" | "clientRequestId", string>> };

export async function submitRemovalRequest(
  payload: unknown,
  repo: RemovalRepository = prismaRemovalRepository,
): Promise<RemovalServiceResult> {
  const parsed = removalRequestApiSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Partial<
      Record<"reference" | "reason" | "email" | "clientRequestId", string>
    > = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        key === "reference" ||
        key === "reason" ||
        key === "email" ||
        key === "clientRequestId"
      ) {
        fieldErrors[key] = issue.code;
      }
    }
    return { ok: false, fieldErrors };
  }

  const saved = await repo.createIdempotent({
    clientRequestId: parsed.data.clientRequestId,
    reference: parsed.data.reference,
    expedient: parsed.data.expedient ? parsed.data.expedient : null,
    reason: parsed.data.reason,
    email: parsed.data.email ? parsed.data.email : null,
  });

  return { ok: true, id: saved.id, created: saved.created };
}
