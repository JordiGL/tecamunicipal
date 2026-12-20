import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import {
  listTopicsForUser,
  updateUserSubscription,
} from "@/server/subscriptions/subscriptions.service";

export async function GET() {
  const auth = await requireRoutePermission("GET /api/subscriptions");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  try {
    const items = await listTopicsForUser(auth.user.id);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    console.error("GET /api/subscriptions failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireRoutePermission("PUT /api/subscriptions");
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
    const result = await updateUserSubscription(auth.user.id, body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "NOT_FOUND" ? 404 : 400 },
      );
    }
    return NextResponse.json({ items: result.items }, { status: 200 });
  } catch (error) {
    console.error("PUT /api/subscriptions failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
