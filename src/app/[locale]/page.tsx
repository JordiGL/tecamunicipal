import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/config/routing";
import { Button } from "@/components/ui/button";
import { DocumentsIndexShell } from "@/components/documents/documents-index-shell";
import {
  buildDocumentsQueryString,
  parseDocumentFilters,
} from "@/lib/document-filters";
import { listPublicDocuments } from "@/server/documents/documents.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "documents" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  };
}

export default async function DocumentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, rawSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  setRequestLocale(locale);

  const normalized = parseDocumentFilters(rawSearchParams);
  const [t, initialData] = await Promise.all([
    getTranslations("documents"),
    listPublicDocuments(rawSearchParams),
  ]);

  // La clave reinicia el estado cliente (tandas extra e input) al cambiar los filtros de la URL.
  const filterKey = buildDocumentsQueryString(normalized) || "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {t("pageTitle")}
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t("pageDescription")}
          </p>
        </div>

        <div className="ml-auto flex justify-end">
          <Button asChild>
            <Link href="/seguiment">{t("primaryAction")}</Link>
          </Button>
        </div>
      </div>

      <DocumentsIndexShell
        key={filterKey}
        initialData={initialData}
        initialFilters={{
          q: normalized.q,
          categoria: normalized.categoria,
          des: normalized.des,
          fins: normalized.fins,
        }}
      />
    </div>
  );
}
