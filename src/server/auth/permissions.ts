export type AppRole = "visitor" | "member" | "admin";

/**
 * Único archivo de permisos del servidor (PLANTILLA.md punto 9).
 * Toda ruta bajo `src/app/api/` debe estar declarada aquí; si falta una, el test falla
 * y `canAccessRoute` deniega el acceso por defecto.
 */
export const ROUTE_PERMISSIONS = {
  "GET /api/documents": ["visitor", "member", "admin"],
  "GET /api/rss": ["visitor", "member", "admin"],
  "POST /api/removal-requests": ["visitor", "member", "admin"],
  "POST /api/auth/magic-link": ["visitor", "member", "admin"],
  "GET /api/auth/verify": ["visitor", "member", "admin"],
  "POST /api/auth/verify-code": ["visitor", "member", "admin"],
  "GET /api/auth/google": ["visitor", "member", "admin"],
  "GET /api/auth/google/callback": ["visitor", "member", "admin"],
  "GET /api/auth/passkeys": ["member", "admin"],
  "DELETE /api/auth/passkeys/[id]": ["member", "admin"],
  "POST /api/auth/passkeys/register/options": ["member", "admin"],
  "POST /api/auth/passkeys/register/verify": ["member", "admin"],
  "POST /api/auth/passkeys/login/options": ["visitor", "member", "admin"],
  "POST /api/auth/passkeys/login/verify": ["visitor", "member", "admin"],
  "POST /api/auth/logout": ["member", "admin"],
  "DELETE /api/account": ["member", "admin"],
  "GET /api/subscriptions": ["member", "admin"],
  "PUT /api/subscriptions": ["member", "admin"],
  "PATCH /api/subscriptions/pause-all": ["member", "admin"],
  "GET /api/notifications": ["member", "admin"],
  "PATCH /api/notifications/[id]": ["member", "admin"],
  "POST /api/notifications/read-all": ["member", "admin"],
  "GET /api/admin/documents": ["admin"],
  "POST /api/admin/documents": ["admin"],
  "PATCH /api/admin/documents/[id]": ["admin"],
  "GET /api/admin/sources": ["admin"],
  "POST /api/admin/sources": ["admin"],
  "PATCH /api/admin/sources/[id]": ["admin"],
  "GET /api/admin/removal-requests": ["admin"],
  "PATCH /api/admin/removal-requests/[id]": ["admin"],
} as const satisfies Record<string, readonly AppRole[]>;

export type RoutePermissionKey = keyof typeof ROUTE_PERMISSIONS;

export function canAccessRoute(role: AppRole, route: string): boolean {
  const allowed = (ROUTE_PERMISSIONS as Record<string, readonly AppRole[] | undefined>)[route];
  if (!allowed) return false;
  return allowed.includes(role);
}
