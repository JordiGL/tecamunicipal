import { NextResponse } from "next/server";
import { removeUserPasskey } from "@/server/auth/passkeys.service";
import { requireRoutePermission } from "@/server/auth/session";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoutePermission("DELETE /api/auth/passkeys/[id]");
  if (!auth.ok || !auth.user) {
    return auth.ok
      ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
      : auth.response;
  }

  const { id } = await context.params;
  try {
    const deleted = await removeUserPasskey(auth.user.id, id);
    if (!deleted) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/auth/passkeys/[id] failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
