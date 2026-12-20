import { describe, expect, it } from "vitest";
import { buildRssFeedXml, escapeXml } from "./rss";

describe("RSS builder", () => {
  it("escapa caracteres XML especiales y genera un feed RSS 2.0 válido", () => {
    expect(escapeXml(`Ple <extra> & "acords" '2026'`)).toBe(
      "Ple &lt;extra&gt; &amp; &quot;acords&quot; &apos;2026&apos;",
    );

    const xml = buildRssFeedXml({
      locale: "ca",
      title: "Teca Municipal · Plens",
      description: "Metadades públiques",
      selfUrl: "https://tecamunicipal.cat/api/rss?locale=ca&categoria=plens",
      siteUrl: "https://tecamunicipal.cat/ca?categoria=plens",
      items: [
        {
          id: "doc_1",
          title: "Ordre del dia & pressupost",
          summary: "Resum <net>",
          docType: "Ordre del dia",
          expedientCode: "PLE-2026/0012",
          publishedAt: "2026-12-18T09:00:00.000Z",
          officialUrl: "https://seu.municipi-exemple.cat/plens/1",
          categorySlug: "plens",
          sourceName: "Seu electrònica",
          sourceUrl: "https://seu.municipi-exemple.cat",
        },
      ],
    });

    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain("<title>Ordre del dia &amp; pressupost</title>");
    expect(xml).toContain("<category>plens</category>");
    expect(xml).toContain("https://tecamunicipal.cat/ca/documents/doc_1");
  });
});
