import { NextRequest, NextResponse } from "next/server";
import { requireRoutePermission } from "@/server/auth/session";
import { submitRemovalRequest } from "@/server/removal/removal.service";

export async function POST(request: NextRequest) {
  const auth = await requireRoutePermission("POST /api/removal-requests");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const result = await submitRemovalRequest(body);
    if (!result.ok) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", fieldErrors: result.fieldErrors },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { id: result.id, created: result.created },
      { status: result.created ? 201 : 200 },
    );
  } catch (error) {
    console.error("POST /api/removal-requests failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
