import {
  ArrowRight,
  Bell,
  Clock,
  ExternalLink,
  FileSearch,
  Landmark,
  Rss,
  Search,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Link } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { QuickSearchForm } from "@/components/home/quick-search-form";
import { formatMunicipalDate } from "@/lib/format-date";
import type { HomeOverviewData } from "@/server/documents/documents.types";

export interface OverviewUserState {
  unreadAlertsCount: number;
  followedTopicsCount: number;
  totalTopicsCount: number;
}

export async function HomeOverview({
  locale,
  overview,
  userState,
}: {
  locale: string;
  overview: HomeOverviewData;
  userState: OverviewUserState | null;
}) {
  const [t, tDocs] = await Promise.all([
    getTranslations("overview"),
    getTranslations("documents"),
  ]);

  const rssHref = `/api/rss?locale=${locale}`;

  return (
    <div className="space-y-4">
      {/* Tarjeta superior: buscador rápido + accesos por categoría */}
      <Block className="space-y-4 bg-card shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <BlockHeader
            as="h1"
            icon={<Search />}
            title={t("searchTitle")}
            description={t("searchDescription")}
          />

          <div className="ml-auto flex justify-end">
            <Button size="sm" asChild>
              <Link href="/seguiment">{tDocs("primaryAction")}</Link>
            </Button>
          </div>
        </div>

        <QuickSearchForm />

        <div className="flex flex-wrap gap-2">
          {overview.categoryCounts.map((category) => (
            <Link
              key={category.slug}
              href={`/documents?categoria=${category.slug}`}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{tDocs(`categories.${category.slug}`)}</span>
              <Badge tone="neutral" className="tabular-nums">
                {category.count}
              </Badge>
            </Link>
          ))}
        </div>
      </Block>

      {/* Dos columnas independientes según BLOQUES.md */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Columna izquierda (2/3): últimas publicaciones */}
        <Block className="space-y-4 bg-card shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <BlockHeader
              icon={<Clock />}
              title={t("latestTitle")}
              description={t("latestDescription")}
            />
            <Badge tone="primary" className="tabular-nums">
              {t("totalBadge", { count: overview.totalDocuments })}
            </Badge>
          </div>

          {overview.latestDocuments.length > 0 ? (
            <div className="space-y-3">
              {overview.latestDocuments.map((doc) => (
                <article
                  key={doc.id}
                  className="space-y-2.5 rounded-lg border border-border bg-muted/30 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="neutral">
                        {tDocs(`categories.${doc.categorySlug}`)}
                      </Badge>
                      <Badge tone="neutral">{doc.docType}</Badge>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {formatMunicipalDate(doc.publishedAt, locale)} ·{" "}
                      {doc.expedientCode}
                    </span>
                  </div>

                  <h3 className="font-heading text-sm font-semibold leading-snug text-foreground">
                    <Link
                      href={`/documents/${doc.id}`}
                      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {doc.title}
                    </Link>
                  </h3>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {tDocs("sourcePrefix")}: {doc.sourceName}
                    </span>
                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/documents/${doc.id}`}>
                          {tDocs("viewDetail")}
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={doc.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>{tDocs("openOfficial")}</span>
                          <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <InnerBlock className="flex flex-col items-center py-8 text-center">
              <span
                aria-hidden
                className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary"
              >
                <FileSearch className="size-5" />
              </span>
              <h3 className="text-sm font-semibold text-foreground">
                {tDocs("emptyTitle")}
              </h3>
              <p className="mt-1 max-w-prose text-sm text-muted-foreground">
                {tDocs("emptyDescription")}
              </p>
            </InnerBlock>
          )}

          <div className="flex justify-end">
            <Button variant="outline" asChild>
              <Link href="/documents">
                <span>{t("viewAllDocuments")}</span>
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </Block>

        {/* Columna derecha (1/3): estado de avisos + fuentes oficiales */}
        <div className="space-y-4">
          <Block className="space-y-4 bg-card shadow-sm">
            <BlockHeader
              icon={<Bell />}
              title={t("alertsTitle")}
              description={t("alertsDescription")}
            />

            <InnerBlock className="space-y-3">
              {userState ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">
                      {t("unreadAlertsLabel")}
                    </span>
                    <Badge
                      tone={userState.unreadAlertsCount > 0 ? "primary" : "neutral"}
                      className="tabular-nums"
                    >
                      {userState.unreadAlertsCount}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">
                      {t("followedTopicsLabel")}
                    </span>
                    <Badge tone="neutral" className="tabular-nums">
                      {userState.followedTopicsCount} / {userState.totalTopicsCount}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <Button variant="outline" size="sm" asChild>
                      <a href={rssHref} target="_blank" rel="noopener noreferrer">
                        <Rss className="size-3.5" aria-hidden />
                        <span>{tDocs("rssAction")}</span>
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/avisos">{t("openAlerts")}</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    {t("visitorAlertsBody")}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a href={rssHref} target="_blank" rel="noopener noreferrer">
                        <Rss className="size-3.5" aria-hidden />
                        <span>{tDocs("rssAction")}</span>
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/opcions?tab=compte">
                        {t("signInAction")}
                      </Link>
                    </Button>
                  </div>
                </>
              )}
            </InnerBlock>
          </Block>

          <Block className="space-y-4 bg-card shadow-sm">
            <BlockHeader
              icon={<Landmark />}
              title={t("sourcesTitle")}
              description={t("sourcesDescription")}
            />

            <InnerBlock className="space-y-2.5">
              {overview.activeSources.length > 0 ? (
                overview.activeSources.map((source) => (
                  <div
                    key={source.id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <a
                      href={source.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 truncate text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {source.name}
                    </a>
                    <Badge tone="success" className="shrink-0">
                      {t("sourceActiveBadge")}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("sourcesEmpty")}
                </p>
              )}
            </InnerBlock>
          </Block>
        </div>
      </div>
    </div>
  );
}
