"use client";

import { ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMunicipalDate } from "@/lib/format-date";
import type { PublicDocumentItem } from "@/server/documents/documents.types";

export function DocumentsList({
  items,
  view,
}: {
  items: PublicDocumentItem[];
  view: "cards" | "table";
}) {
  const t = useTranslations("documents");
  const locale = useLocale();

  const renderCards = (extraClass?: string) => (
    <div className={extraClass}>
      <div className="divide-y divide-border">
        {items.map((doc) => {
          const formattedDate = formatMunicipalDate(doc.publishedAt, locale);
          return (
            <article
              key={doc.id}
              className="space-y-2.5 p-4 transition-colors duration-150 hover:bg-hover/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="neutral">
                    {t(`categories.${doc.categorySlug}`)}
                  </Badge>
                  <Badge tone="neutral">{doc.docType}</Badge>
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formattedDate} · {doc.expedientCode}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-heading text-base font-semibold leading-snug text-foreground">
                  <Link
                    href={`/documents/${doc.id}`}
                    className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {doc.title}
                  </Link>
                </h3>
                <p className="max-w-prose text-sm text-muted-foreground">
                  {doc.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-muted-foreground">
                  {t("sourcePrefix")}: {doc.sourceName}
                </span>
                <div className="ml-auto flex flex-wrap justify-end gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/documents/${doc.id}`}>{t("viewDetail")}</Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={doc.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{t("openOfficial")}</span>
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );

  if (view === "cards") {
    return renderCards();
  }

  return (
    <>
      {/* En móvil siempre tarjetas (PLANTILLA.md punto 6) */}
      {renderCards("md:hidden")}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase text-muted-foreground">
              <th className="px-4 py-2.5 font-bold">{t("table.document")}</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-bold">
                {t("table.category")}
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 font-bold">
                {t("table.expedient")}
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 font-bold">
                {t("table.date")}
              </th>
              <th className="px-4 py-2.5 text-right">
                <span className="sr-only">{t("table.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((doc) => (
              <tr
                key={doc.id}
                className="transition-colors duration-150 hover:bg-hover/60"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/documents/${doc.id}`}
                    className="font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {doc.title}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {doc.docType} · {doc.sourceName}
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3">
                  <Badge tone="neutral">
                    {t(`categories.${doc.categorySlug}`)}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                  {doc.expedientCode}
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                  {formatMunicipalDate(doc.publishedAt, locale)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={doc.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{t("openOfficial")}</span>
                        <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
