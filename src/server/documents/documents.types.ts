import type { CategorySlug } from "@/lib/document-filters";

export interface PublicDocumentItem {
  id: string;
  title: string;
  summary: string;
  docType: string;
  expedientCode: string;
  publishedAt: string;
  officialUrl: string;
  categorySlug: CategorySlug;
  sourceName: string;
  sourceUrl: string;
}

export interface PublicDocumentListResult {
  items: PublicDocumentItem[];
  total: number;
  hasMore: boolean;
  nextOffset: number;
}

export interface CategoryDocumentCount {
  slug: CategorySlug;
  count: number;
}

export interface PublicSourceSummary {
  id: string;
  name: string;
  baseUrl: string;
}

export interface HomeOverviewData {
  totalDocuments: number;
  latestDocuments: PublicDocumentItem[];
  categoryCounts: CategoryDocumentCount[];
  activeSources: PublicSourceSummary[];
}
