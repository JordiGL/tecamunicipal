import { NextRequest, NextResponse } from "next/server";
import { APP } from "@/config/app";
import { verifyMagicLinkAndCreateSession } from "@/server/auth/auth.service";
import {
  attachSessionCookie,
  getRequestOrigin,
  requireRoutePermission,
} from "@/server/auth/session";

export async function GET(request: NextRequest) {
  const auth = await requireRoutePermission("GET /api/auth/verify");
  if (!auth.ok) return auth.response;

  const token = request.nextUrl.searchParams.get("token") ?? "";
  const rawLocale = request.nextUrl.searchParams.get("locale");
  const safeLocale = APP.locales.some((loc) => loc === rawLocale)
    ? (rawLocale as (typeof APP.locales)[number])
    : APP.defaultLocale;
  const origin = getRequestOrigin(request);

  try {
    const verified = await verifyMagicLinkAndCreateSession(token, safeLocale);
    if (!verified) {
      return NextResponse.redirect(
        new URL(`/${safeLocale}/opcions?tab=compte&auth=invalid`, origin),
      );
    }

    const response = NextResponse.redirect(
      new URL(`/${safeLocale}/seguiment`, origin),
    );
    attachSessionCookie(response, verified.sessionToken, verified.expiresAt, request);
    return response;
  } catch (error) {
    console.error("GET /api/auth/verify failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.redirect(
      new URL(`/${safeLocale}/opcions?tab=compte&auth=error`, origin),
    );
  }
}
