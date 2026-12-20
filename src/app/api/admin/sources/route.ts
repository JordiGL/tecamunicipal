import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import {
  createAdminSource,
  listAdminSources,
} from "@/server/admin/admin.service";

export async function GET() {
  const auth = await requireRoutePermission("GET /api/admin/sources");
  if (!auth.ok) return auth.response;

  try {
    const items = await listAdminSources();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/sources failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission("POST /api/admin/sources");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await createAdminSource(body);
    if (!result.ok) {
      const status = result.error === "DUPLICATE_SLUG" ? 409 : 400;
      return NextResponse.json({ error: result.error }, { status });
    }
    return NextResponse.json({ source: result.source }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/sources failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
