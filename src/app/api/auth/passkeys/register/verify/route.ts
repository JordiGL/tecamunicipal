import { NextRequest, NextResponse } from "next/server";
import { completePasskeyRegistration } from "@/server/auth/passkeys.service";
import {
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission(
    "POST /api/auth/passkeys/register/verify",
  );
  if (!auth.ok || !auth.user) {
    return auth.ok
      ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
      : auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await completePasskeyRegistration(
      auth.user,
      body,
      getRequestOrigin(request),
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ passkey: result.passkey }, { status: 201 });
  } catch (error) {
    console.error("POST /api/auth/passkeys/register/verify failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
