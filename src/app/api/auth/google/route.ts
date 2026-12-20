import { NextRequest, NextResponse } from "next/server";
import { APP } from "@/config/app";
import { startGoogleOAuthFlow } from "@/server/auth/google.service";
import {
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function GET(request: NextRequest) {
  const auth = await requireRoutePermission("GET /api/auth/google");
  if (!auth.ok) return auth.response;

  const rawLocale = request.nextUrl.searchParams.get("locale");
  const safeLocale = APP.locales.some((loc) => loc === rawLocale)
    ? (rawLocale as (typeof APP.locales)[number])
    : APP.defaultLocale;
  const origin = getRequestOrigin(request);

  try {
    const result = await startGoogleOAuthFlow(origin, safeLocale);
    if (!result.ok) {
      return NextResponse.redirect(
        new URL(`/${safeLocale}/opcions?tab=compte&auth=error`, origin),
      );
    }
    return NextResponse.redirect(result.authorizeUrl);
  } catch (error) {
    console.error("GET /api/auth/google failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.redirect(
      new URL(`/${safeLocale}/opcions?tab=compte&auth=error`, origin),
    );
  }
}
