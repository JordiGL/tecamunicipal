import { NextResponse } from "next/server";
import { listUserPasskeys } from "@/server/auth/passkeys.service";
import { requireRoutePermission } from "@/server/auth/session";

export async function GET() {
  const auth = await requireRoutePermission("GET /api/auth/passkeys");
  if (!auth.ok || !auth.user) {
    return auth.ok
      ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
      : auth.response;
  }

  try {
    const items = await listUserPasskeys(auth.user.id);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    console.error("GET /api/auth/passkeys failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
