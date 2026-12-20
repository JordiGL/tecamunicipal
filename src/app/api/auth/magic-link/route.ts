import { NextRequest, NextResponse } from "next/server";
import { requestMagicLink } from "@/server/auth/auth.service";
import { getRequestOrigin, requireRoutePermission } from "@/server/auth/session";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission("POST /api/auth/magic-link");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await requestMagicLink(body, getRequestOrigin(request));
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json(
      {
        sent: true,
        ...(result.devMagicUrl ? { devMagicUrl: result.devMagicUrl } : {}),
        ...(result.devCode ? { devCode: result.devCode } : {}),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("POST /api/auth/magic-link failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
