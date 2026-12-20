import { NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { markAllUserNotificationsRead } from "@/server/notifications/notifications.service";

export async function POST() {
  const auth = await requireRoutePermission("POST /api/notifications/read-all");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  try {
    const updated = await markAllUserNotificationsRead(auth.user.id);
    return NextResponse.json({ updated }, { status: 200 });
  } catch (error) {
    console.error("POST /api/notifications/read-all failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
