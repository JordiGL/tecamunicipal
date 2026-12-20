import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { APP } from "@/config/app";
import { resolveSessionUser } from "./auth.service";
import type { AuthenticatedUser } from "./auth.repository";
import { canAccessRoute, type AppRole, type RoutePermissionKey } from "./permissions";

/**
 * Resuelve el origen real desde las cabeceras de la petición (`x-forwarded-host` / `host`)
 * para no cambiar entre `127.0.0.1` y `localhost` ni perder la cookie de sesión en redirects.
 */
export function getRequestOrigin(request: NextRequest): string {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "");
  if (host) {
    return `${proto}://${host}`;
  }
  return request.nextUrl.origin;
}

export function isSecureRequest(request?: NextRequest): boolean {
  if (request) {
    const proto =
      request.headers.get("x-forwarded-proto") ??
      request.nextUrl.protocol.replace(":", "");
    return proto === "https";
  }
  return process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_MAGIC_LINK !== "true";
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(APP.sessionCookie)?.value;
  if (!token) return null;
  try {
    return await resolveSessionUser(token);
  } catch {
    return null;
  }
}

export function attachSessionCookie(
  response: NextResponse,
  sessionToken: string,
  expiresAt: Date,
  request?: NextRequest,
): void {
  response.cookies.set(APP.sessionCookie, sessionToken, {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request?: NextRequest,
): void {
  response.cookies.set(APP.sessionCookie, "", {
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Comprueba en el servidor el permiso centralizado de una ruta API.
 * Si el visitante no está autenticado devuelve 401; si su rol no tiene permiso devuelve 403.
 */
export async function requireRoutePermission(
  route: RoutePermissionKey,
): Promise<
  | { ok: true; user: AuthenticatedUser | null; role: AppRole }
  | { ok: false; response: NextResponse }
> {
  const user = await getCurrentUser();
  const role: AppRole = user ? user.role : "visitor";

  if (!canAccessRoute(role, route)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: user ? "FORBIDDEN" : "UNAUTHORIZED" },
        { status: user ? 403 : 401 },
      ),
    };
  }

  return { ok: true, user, role };
}
