import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import {
  createAdminDocument,
  listAdminDocuments,
} from "@/server/admin/admin.service";

export async function GET() {
  const auth = await requireRoutePermission("GET /api/admin/documents");
  if (!auth.ok) return auth.response;

  try {
    const items = await listAdminDocuments();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/documents failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission("POST /api/admin/documents");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await createAdminDocument(body);
    if (!result.ok) {
      const status = result.error === "DUPLICATE_EXPEDIENT" ? 409 : 400;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json(
      { document: result.document, notifiedCount: result.notifiedCount },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/admin/documents failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
