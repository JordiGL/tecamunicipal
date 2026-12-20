import { NextRequest, NextResponse } from "next/server";
import { verifyEmailCodeAndCreateSession } from "@/server/auth/auth.service";
import {
  attachSessionCookie,
  requireRoutePermission,
} from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission("POST /api/auth/verify-code");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await verifyEmailCodeAndCreateSession(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "INVALID_CODE" ? 401 : 400 },
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        redirectTo: `/${result.user.locale}/seguiment`,
      },
      { status: 200 },
    );
    attachSessionCookie(response, result.sessionToken, result.expiresAt, request);
    return response;
  } catch (error) {
    console.error("POST /api/auth/verify-code failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
