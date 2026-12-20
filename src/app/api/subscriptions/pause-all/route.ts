import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { setAllUserSubscriptionsPaused } from "@/server/subscriptions/subscriptions.service";

export async function PATCH(request: NextRequest) {
  const auth = await requireRoutePermission("PATCH /api/subscriptions/pause-all");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await setAllUserSubscriptionsPaused(auth.user.id, body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ items: result.items }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/subscriptions/pause-all failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
