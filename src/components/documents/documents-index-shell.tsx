"use client";

import { useState } from "react";
import {
  ChevronDown,
  FileSearch,
  LayoutGrid,
  List,
  Rss,
  Search,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, useRouter } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { DocumentsList } from "@/components/documents/documents-list";
import {
  CATEGORY_SLUGS,
  DEFAULT_PAGE_SIZE,
  buildDocumentsQueryString,
  hasActiveDocumentFilters,
  type CategorySlug,
} from "@/lib/document-filters";
import { createPreference } from "@/lib/preference";
import type { PublicDocumentListResult } from "@/server/documents/documents.types";

type ViewMode = "cards" | "table";

const useDocumentsView = createPreference<ViewMode>(
  "documents_view",
  "cards",
  (value): value is ViewMode => value === "cards" || value === "table",
);

export interface InitialDocumentFilters {
  q: string;
  categoria?: CategorySlug;
  des?: string;
  fins?: string;
}

export function DocumentsIndexShell({
  initialData,
  initialFilters,
}: {
  initialData: PublicDocumentListResult;
  initialFilters: InitialDocumentFilters;
}) {
  const t = useTranslations("documents");
  const locale = useLocale();
  const router = useRouter();
  const [view, setView] = useDocumentsView();

  const rssHref = initialFilters.categoria
    ? `/api/rss?locale=${locale}&categoria=${initialFilters.categoria}`
    : `/api/rss?locale=${locale}`;

  const [queryInput, setQueryInput] = useState(initialFilters.q);
  const [extraItems, setExtraItems] = useState<PublicDocumentListResult["items"]>([]);
  const [hasMoreOverride, setHasMoreOverride] = useState<boolean | null>(null);
  const [nextOffsetOverride, setNextOffsetOverride] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const items = [...initialData.items, ...extraItems];
  const hasMore = hasMoreOverride ?? initialData.hasMore;
  const nextOffset = nextOffsetOverride ?? initialData.nextOffset;
  const filtersActive = hasActiveDocumentFilters(initialFilters);

  function navigateWithFilters(next: {
    q?: string;
    categoria?: string;
    des?: string;
    fins?: string;
  }) {
    const qs = buildDocumentsQueryString(next);
    router.replace(qs ? `/documents${qs}` : "/documents");
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithFilters({ ...initialFilters, q: queryInput });
  }

  function handleClearFilters() {
    setQueryInput("");
    router.replace("/documents");
  }

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const sp = new URLSearchParams();
      if (initialFilters.q) sp.set("q", initialFilters.q);
      if (initialFilters.categoria) sp.set("categoria", initialFilters.categoria);
      if (initialFilters.des) sp.set("des", initialFilters.des);
      if (initialFilters.fins) sp.set("fins", initialFilters.fins);
      sp.set("offset", String(nextOffset));
      sp.set("limit", String(DEFAULT_PAGE_SIZE));

      const response = await fetch(`/api/documents?${sp.toString()}`);
      if (!response.ok) throw new Error("LOAD_FAILED");
      const page = (await response.json()) as PublicDocumentListResult;
      setExtraItems((prev) => [...prev, ...page.items]);
      setHasMoreOverride(page.hasMore);
      setNextOffsetOverride(page.nextOffset);
    } catch {
      toast.error(t("loadMoreError"));
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="space-y-3 border-b border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="font-semibold text-foreground">
              {t("pageTitle")}
            </h1>
            <Badge tone="primary" className="tabular-nums">
              {initialData.total}
            </Badge>
          </div>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              title={t("rssTitle")}
            >
              <a href={rssHref} target="_blank" rel="noopener noreferrer">
                <Rss className="size-3.5" aria-hidden />
                <span>{t("rssAction")}</span>
              </a>
            </Button>

            <div className="hidden md:block">
              <Segmented
                label={t("viewLabel")}
                value={view}
                onChange={setView}
                options={[
                  {
                    value: "cards",
                    label: (
                      <>
                        <LayoutGrid className="size-3.5" aria-hidden />
                        <span>{t("viewCards")}</span>
                      </>
                    ),
                  },
                  {
                    value: "table",
                    label: (
                      <>
                        <List className="size-3.5" aria-hidden />
                        <span>{t("viewTable")}</span>
                      </>
                    ),
                  },
                ]}
              />
            </div>

            <Button size="sm" asChild>
              <Link href="/seguiment">{t("primaryAction")}</Link>
            </Button>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchLabel")}
              className="h-9 pl-9"
            />
          </div>

          <div className="relative w-56 max-w-full">
            <select
              value={initialFilters.categoria ?? "all"}
              onChange={(event) =>
                navigateWithFilters({
                  ...initialFilters,
                  q: queryInput,
                  categoria:
                    event.target.value === "all"
                      ? undefined
                      : event.target.value,
                })
              }
              aria-label={t("categoryLabel")}
              className="h-9 w-full appearance-none rounded-md border border-input bg-card pl-3 pr-9 text-base text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
            >
              <option value="all">{t("categoryAll")}</option>
              {CATEGORY_SLUGS.map((slug) => (
                <option key={slug} value={slug}>
                  {t(`categories.${slug}`)}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>

          <Input
            type="date"
            value={initialFilters.des ?? ""}
            onChange={(event) =>
              navigateWithFilters({
                ...initialFilters,
                q: queryInput,
                des: event.target.value || undefined,
              })
            }
            aria-label={t("dateFromLabel")}
            title={t("dateFromLabel")}
            className="h-9 w-40 tabular-nums"
          />

          <Input
            type="date"
            value={initialFilters.fins ?? ""}
            onChange={(event) =>
              navigateWithFilters({
                ...initialFilters,
                q: queryInput,
                fins: event.target.value || undefined,
              })
            }
            aria-label={t("dateToLabel")}
            title={t("dateToLabel")}
            className="h-9 w-40 tabular-nums"
          />

          <div className="ml-auto flex flex-wrap justify-end gap-2">
            {filtersActive && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
              >
                <X className="size-3.5" aria-hidden />
                <span>{t("clearFilters")}</span>
              </Button>
            )}
            <Button type="submit" variant="outline" size="sm">
              {t("searchSubmit")}
            </Button>
          </div>
        </form>
      </div>

      {items.length > 0 ? (
        <>
          <DocumentsList items={items} view={view} />
          {hasMore && (
            <div className="flex justify-end border-t border-border p-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                {loadingMore ? t("loadingMore") : t("loadMore")}
              </Button>
            </div>
          )}
        </>
      ) : filtersActive ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span
            aria-hidden
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary"
          >
            <FileSearch className="size-6" />
          </span>
          <h3 className="font-semibold text-foreground">
            {t("noResultsTitle")}
          </h3>
          <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
            {t("noResultsDescription")}
          </p>
          <div className="mt-6 flex w-full justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleClearFilters}
            >
              {t("clearFilters")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span
            aria-hidden
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary"
          >
            <FileSearch className="size-6" />
          </span>
          <h3 className="font-semibold text-foreground">{t("emptyTitle")}</h3>
          <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
            {t("emptyDescription")}
          </p>
          <div className="mt-6 flex w-full flex-wrap justify-end gap-2">
            <Button variant="outline" asChild>
              <Link href="/opcions?tab=retirada">
                {t("emptyActionRemoval")}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/opcions?tab=sobre">{t("emptyActionAbout")}</Link>
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
