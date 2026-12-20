import { NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { listAdminRemovalRequests } from "@/server/admin/admin.service";

export async function GET() {
  const auth = await requireRoutePermission("GET /api/admin/removal-requests");
  if (!auth.ok) return auth.response;

  try {
    const items = await listAdminRemovalRequests();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/removal-requests failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
