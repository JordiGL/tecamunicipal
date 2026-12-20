import { NextResponse } from "next/server";
import { deleteUserAccount } from "@/server/auth/auth.service";
import { clearSessionCookie, requireRoutePermission } from "@/server/auth/session";

export async function DELETE() {
  const auth = await requireRoutePermission("DELETE /api/account");
  if (!auth.ok || !auth.user) {
    return auth.ok ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) : auth.response;
  }

  try {
    await deleteUserAccount(auth.user.id);
    const response = NextResponse.json({ deleted: true }, { status: 200 });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("DELETE /api/account failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
