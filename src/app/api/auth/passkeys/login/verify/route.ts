import { NextRequest, NextResponse } from "next/server";
import { completePasskeyLogin } from "@/server/auth/passkeys.service";
import {
  attachSessionCookie,
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission(
    "POST /api/auth/passkeys/login/verify",
  );
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await completePasskeyLogin(body, getRequestOrigin(request));
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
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
    console.error("POST /api/auth/passkeys/login/verify failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
