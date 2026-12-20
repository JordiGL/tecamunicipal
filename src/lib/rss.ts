import { APP } from "@/config/app";
import type { PublicDocumentItem } from "@/server/documents/documents.types";

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function buildRssFeedXml(options: {
  locale: string;
  title: string;
  description: string;
  selfUrl: string;
  siteUrl: string;
  items: PublicDocumentItem[];
}): string {
  const { locale, title, description, selfUrl, siteUrl, items } = options;
  const lastBuildDate = (
    items[0]?.publishedAt ? new Date(items[0].publishedAt) : new Date()
  ).toUTCString();

  const itemsXml = items
    .map((doc) => {
      const detailUrl = `${APP.url}/${locale}/documents/${doc.id}`;
      const pubDate = new Date(doc.publishedAt).toUTCString();
      return [
        "    <item>",
        `      <title>${escapeXml(doc.title)}</title>`,
        `      <link>${escapeXml(detailUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(detailUrl)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(doc.categorySlug)}</category>`,
        `      <description>${escapeXml(`${doc.summary} (${doc.expedientCode} · ${doc.sourceName})`)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <description>${escapeXml(description)}</description>`,
    `    <language>${escapeXml(locale)}</language>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    "  </channel>",
    "</rss>",
  ]
    .filter(Boolean)
    .join("\n");
}
