import { NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { markUserNotificationRead } from "@/server/notifications/notifications.service";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoutePermission("PATCH /api/notifications/[id]");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  const { id } = await context.params;

  try {
    const found = await markUserNotificationRead(auth.user.id, id);
    if (!found) {
      // 404 también cuando pertenece a otro usuario para no delatar su existencia.
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/notifications/[id] failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
