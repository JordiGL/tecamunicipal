import { NextResponse } from "next/server";
import { logoutAllUserSessions } from "@/server/auth/auth.service";
import { clearSessionCookie, requireRoutePermission } from "@/server/auth/session";

export async function POST() {
  const auth = await requireRoutePermission("POST /api/auth/logout");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  try {
    await logoutAllUserSessions(auth.user.id);
    const response = NextResponse.json({ ok: true }, { status: 200 });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("POST /api/auth/logout failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
