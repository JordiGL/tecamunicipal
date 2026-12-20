import { NextRequest, NextResponse } from "next/server";
import { createPasskeyLoginOptions } from "@/server/auth/passkeys.service";
import {
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission(
    "POST /api/auth/passkeys/login/options",
  );
  if (!auth.ok) return auth.response;

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const options = await createPasskeyLoginOptions(
      body,
      getRequestOrigin(request),
    );
    return NextResponse.json(options, { status: 200 });
  } catch (error) {
    console.error("POST /api/auth/passkeys/login/options failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
