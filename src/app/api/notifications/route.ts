import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { listUserNotifications } from "@/server/notifications/notifications.service";

export async function GET(request: NextRequest) {
  const auth = await requireRoutePermission("GET /api/notifications");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  const filter = request.nextUrl.searchParams.get("filter") === "unread" ? "unread" : "all";

  try {
    const result = await listUserNotifications(auth.user.id, filter);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/notifications failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
