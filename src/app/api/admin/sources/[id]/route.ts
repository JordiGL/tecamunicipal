import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { updateAdminSource } from "@/server/admin/admin.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoutePermission("PATCH /api/admin/sources/[id]");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { id } = await context.params;
  try {
    const result = await updateAdminSource(id, body);
    if (!result.ok) {
      const status = result.error === "NOT_FOUND" ? 404 : 400;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json({ source: result.source }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/admin/sources/[id] failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
