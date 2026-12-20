import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { listPublicDocuments } from "@/server/documents/documents.service";

export async function GET(request: NextRequest) {
  const auth = await requireRoutePermission("GET /api/documents");
  if (!auth.ok) return auth.response;

  try {
    const sp = request.nextUrl.searchParams;
    const result = await listPublicDocuments({
      q: sp.get("q"),
      categoria: sp.get("categoria"),
      des: sp.get("des"),
      fins: sp.get("fins"),
      offset: sp.get("offset"),
      limit: sp.get("limit"),
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/documents failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
