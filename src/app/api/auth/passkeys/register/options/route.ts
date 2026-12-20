import { NextRequest, NextResponse } from "next/server";
import { createPasskeyRegistrationOptions } from "@/server/auth/passkeys.service";
import {
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission(
    "POST /api/auth/passkeys/register/options",
  );
  if (!auth.ok || !auth.user) {
    return auth.ok
      ? NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
      : auth.response;
  }

  try {
    const options = await createPasskeyRegistrationOptions(
      auth.user,
      getRequestOrigin(request),
    );
    return NextResponse.json(options, { status: 200 });
  } catch (error) {
    console.error("POST /api/auth/passkeys/register/options failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
