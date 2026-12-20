import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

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

export default async function DocumentsCatalogPage({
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
  const initialData = await listPublicDocuments(rawSearchParams);

  // La clave reinicia el estado cliente (tandas extra e input) al cambiar los filtros de la URL.
  const filterKey = buildDocumentsQueryString(normalized) || "all";

  return (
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
  );
}
