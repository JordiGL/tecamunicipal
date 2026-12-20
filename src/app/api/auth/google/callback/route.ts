import { NextRequest, NextResponse } from "next/server";
import { APP } from "@/config/app";
import { completeGoogleOAuthFlow } from "@/server/auth/google.service";
import {
  attachSessionCookie,
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function GET(request: NextRequest) {
  const auth = await requireRoutePermission("GET /api/auth/google/callback");
  if (!auth.ok) return auth.response;

  const code = request.nextUrl.searchParams.get("code") ?? "";
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const origin = getRequestOrigin(request);

  if (!code || !state) {
    return NextResponse.redirect(
      new URL(`/${APP.defaultLocale}/opcions?tab=compte&auth=error`, origin),
    );
  }

  try {
    const result = await completeGoogleOAuthFlow({ code, state, origin });
    if (!result.ok) {
      return NextResponse.redirect(
        new URL(`/${result.locale}/opcions?tab=compte&auth=error`, origin),
      );
    }

    const response = NextResponse.redirect(
      new URL(`/${result.locale}/seguiment`, origin),
    );
    attachSessionCookie(response, result.sessionToken, result.expiresAt, request);
    return response;
  } catch (error) {
    console.error("GET /api/auth/google/callback failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.redirect(
      new URL(`/${APP.defaultLocale}/opcions?tab=compte&auth=error`, origin),
    );
  }
}
