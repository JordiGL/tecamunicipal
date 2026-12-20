import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, Globe } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { formatMunicipalDate } from "@/lib/format-date";
import { getPublicDocumentById } from "@/server/documents/documents.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const doc = await getPublicDocumentById(id);
  if (!doc) return {};
  return {
    title: doc.title,
    description: doc.summary,
  };
}

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const [t, doc] = await Promise.all([
    getTranslations("documents"),
    getPublicDocumentById(id),
  ]);

  if (!doc) notFound();

  const formattedDate = formatMunicipalDate(doc.publishedAt, locale);
  const removalHref = `/opcions?tab=retirada&ref=${encodeURIComponent(doc.officialUrl)}&exp=${encodeURIComponent(doc.expedientCode)}`;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <span>{t("detail.backToList")}</span>
        </Link>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{t(`categories.${doc.categorySlug}`)}</Badge>
          <Badge tone="neutral">{doc.docType}</Badge>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {doc.expedientCode}
          </span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          {doc.title}
        </h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Block className="space-y-4 bg-card">
          <BlockHeader
            icon={<FileText />}
            title={t("detail.metadataTitle")}
            description={t("detail.metadataDescription")}
          />

          <InnerBlock className="space-y-1">
            <h3 className="text-xs font-bold uppercase text-muted-foreground">
              {t("detail.summaryLabel")}
            </h3>
            <p className="max-w-prose text-base leading-relaxed text-foreground">
              {doc.summary}
            </p>
          </InnerBlock>

          <InnerBlock>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">
                  {t("detail.categoryLabel")}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {t(`categories.${doc.categorySlug}`)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">
                  {t("detail.typeLabel")}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{doc.docType}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">
                  {t("detail.expedientLabel")}
                </dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-foreground">
                  {doc.expedientCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase text-muted-foreground">
                  {t("detail.dateLabel")}
                </dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-foreground">
                  {formattedDate}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold uppercase text-muted-foreground">
                  {t("detail.sourceLabel")}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{doc.sourceName}</dd>
              </div>
            </dl>
          </InnerBlock>
        </Block>

        <Block className="space-y-4 bg-card">
          <BlockHeader
            icon={<Globe />}
            title={t("detail.externalTitle")}
            description={t("detail.externalDescription")}
          />

          <InnerBlock className="space-y-4">
            <p className="break-all font-mono text-xs text-muted-foreground">
              {doc.officialUrl}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" asChild>
                <Link href={removalHref}>{t("detail.requestRemoval")}</Link>
              </Button>
              <Button asChild>
                <a
                  href={doc.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{t("openOfficial")}</span>
                  <ExternalLink className="size-4" aria-hidden />
                </a>
              </Button>
            </div>
          </InnerBlock>
        </Block>
      </div>
    </div>
  );
}
