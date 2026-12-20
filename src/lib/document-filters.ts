export const CATEGORY_SLUGS = [
  "plens",
  "ordenances",
  "bans",
  "subvencions",
  "licitacions",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const DEFAULT_PAGE_SIZE = 8;
export const MAX_PAGE_SIZE = 50;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface NormalizedDocumentFilters {
  q: string;
  categoria?: CategorySlug;
  des?: string;
  fins?: string;
  offset: number;
  limit: number;
}

export function isCategorySlug(value: unknown): value is CategorySlug {
  return typeof value === "string" && CATEGORY_SLUGS.some((slug) => slug === value);
}

export function isIsoDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function readSingle(value: string | string[] | null | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export function parseDocumentFilters(
  params: Record<string, string | string[] | null | undefined>,
): NormalizedDocumentFilters {
  const rawQ = readSingle(params.q)?.trim() ?? "";
  const rawCat = readSingle(params.categoria);
  const rawFrom = readSingle(params.des);
  const rawTo = readSingle(params.fins);
  const rawOffset = Number.parseInt(readSingle(params.offset) ?? "0", 10);
  const rawLimit = Number.parseInt(readSingle(params.limit) ?? String(DEFAULT_PAGE_SIZE), 10);

  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? rawOffset : 0;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  return {
    q: rawQ.slice(0, 120),
    categoria: isCategorySlug(rawCat) ? rawCat : undefined,
    des: isIsoDateOnly(rawFrom) ? rawFrom : undefined,
    fins: isIsoDateOnly(rawTo) ? rawTo : undefined,
    offset,
    limit,
  };
}

export function buildDocumentsQueryString(filters: {
  q?: string;
  categoria?: string;
  des?: string;
  fins?: string;
}): string {
  const sp = new URLSearchParams();
  if (filters.q?.trim()) sp.set("q", filters.q.trim());
  if (filters.categoria && isCategorySlug(filters.categoria)) {
    sp.set("categoria", filters.categoria);
  }
  if (filters.des && isIsoDateOnly(filters.des)) sp.set("des", filters.des);
  if (filters.fins && isIsoDateOnly(filters.fins)) sp.set("fins", filters.fins);
  const query = sp.toString();
  return query ? `?${query}` : "";
}

export function hasActiveDocumentFilters(filters: {
  q?: string;
  categoria?: string;
  des?: string;
  fins?: string;
}): boolean {
  return Boolean(
    filters.q?.trim() ||
      (filters.categoria && isCategorySlug(filters.categoria)) ||
      (filters.des && isIsoDateOnly(filters.des)) ||
      (filters.fins && isIsoDateOnly(filters.fins)),
  );
}
