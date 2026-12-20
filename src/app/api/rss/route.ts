import { NextRequest, NextResponse } from "next/server";
import { APP } from "@/config/app";
import { isCategorySlug } from "@/lib/document-filters";
import { buildRssFeedXml } from "@/lib/rss";
import { requireRoutePermission } from "@/server/auth/session";
import { listPublicDocuments } from "@/server/documents/documents.service";
import caMessages from "../../../../messages/ca.json";
import esMessages from "../../../../messages/es.json";

export async function GET(request: NextRequest) {
  const auth = await requireRoutePermission("GET /api/rss");
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const rawLocale = sp.get("locale");
  const locale = rawLocale === "es" ? "es" : APP.defaultLocale;
  const rawCat = sp.get("categoria");
  const categoria = isCategorySlug(rawCat) ? rawCat : undefined;

  const messages = locale === "es" ? esMessages : caMessages;

  try {
    const result = await listPublicDocuments({
      categoria,
      offset: "0",
      limit: "20",
    });

    const catLabel = categoria ? messages.documents.categories[categoria] : null;
    const title = catLabel ? `${APP.name} · ${catLabel}` : APP.name;
    const selfQuery = new URLSearchParams();
    selfQuery.set("locale", locale);
    if (categoria) selfQuery.set("categoria", categoria);

    const xml = buildRssFeedXml({
      locale,
      title,
      description: messages.meta.description,
      selfUrl: `${APP.url}/api/rss?${selfQuery.toString()}`,
      siteUrl: categoria
        ? `${APP.url}/${locale}?categoria=${categoria}`
        : `${APP.url}/${locale}`,
      items: result.items,
    });

    return new NextResponse(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    console.error("GET /api/rss failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
