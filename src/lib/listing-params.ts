import type { ProductQuery, SortKey } from "@/lib/data/catalog";

export type RawParams = Record<string, string | string[] | undefined>;

const SORTS: SortKey[] = ["relevance", "popular", "price_asc", "price_desc", "rating", "newest", "discount"];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
const num = (v: string | string[] | undefined) => {
  const n = Number(first(v));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Parse listing URL search params into a catalogue query. */
export function parseListingParams(sp: RawParams): ProductQuery {
  const sort = first(sp.sort) as SortKey | undefined;
  const rating = num(sp.rating);
  return {
    q: first(sp.q)?.slice(0, 100) || undefined,
    sub: first(sp.sub) || undefined,
    brands: all(sp.brand).flatMap((b) => b.split(",")).filter(Boolean).slice(0, 20),
    min: num(sp.min),
    max: num(sp.max),
    rating: rating && rating >= 1 && rating <= 5 ? rating : undefined,
    inStock: first(sp.stock) === "1",
    sale: first(sp.sale) === "1",
    featured: first(sp.featured) === "1",
    newArrivals: first(sp.new) === "1",
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: num(sp.page) ?? 1,
  };
}

/** Build a URL for the listing with some params changed (page resets unless given). */
export function listingHref(basePath: string, sp: RawParams, changes: Record<string, string | string[] | null>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "page") continue;
    for (const value of all(v)) params.append(k, value);
  }
  for (const [k, v] of Object.entries(changes)) {
    params.delete(k);
    if (v == null) continue;
    for (const value of Array.isArray(v) ? v : [v]) params.append(k, value);
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
