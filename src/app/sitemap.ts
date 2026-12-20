import type { MetadataRoute } from "next";
import { APP } from "@/config/app";
import { listPublishedDocumentSitemapEntries } from "@/server/documents/documents.service";

const PUBLIC_PATHS = ["", "/documents", "/seguiment", "/avisos", "/opcions", "/sobre", "/retirada", "/privacitat"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!APP.indexable) return [];
  const entries: MetadataRoute.Sitemap = [];

  for (const path of PUBLIC_PATHS) {
    for (const locale of APP.locales) {
      const languages: Record<string, string> = {};
      for (const altLocale of APP.locales) {
        languages[altLocale] = `${APP.url}/${altLocale}${path}`;
      }
      entries.push({
        url: `${APP.url}/${locale}${path}`,
        lastModified: new Date(),
        alternates: { languages },
      });
    }
  }

  try {
    const docs = await listPublishedDocumentSitemapEntries();
    for (const doc of docs) {
      for (const locale of APP.locales) {
        const languages: Record<string, string> = {};
        for (const altLocale of APP.locales) {
          languages[altLocale] = `${APP.url}/${altLocale}/documents/${doc.id}`;
        }
        entries.push({
          url: `${APP.url}/${locale}/documents/${doc.id}`,
          lastModified: doc.updatedAt,
          alternates: { languages },
        });
      }
    }
  } catch {
    // En builds sin base de datos accesible, mantenemos las rutas estáticas del sitemap.
  }

  return entries;
}
