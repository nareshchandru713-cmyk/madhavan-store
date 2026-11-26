import { db } from "@/lib/server-db";
import { cache } from "react";
import { discountPercent } from "@/lib/pricing";
import type { Banner, Category, ProductCardData, ProductDetail, ProductVariant } from "./types";

type Row = Record<string, unknown>;

export const CARD_SELECT = `
  SELECT p.id, p.sku, p.slug, p.name, p.short_description, p.original_price, p.selling_price, p.discount_percent,
         p.stock_quantity, p.availability, p.low_stock_threshold, p.rating_avg, p.rating_count, p.demo_review_count,
         p.is_featured, p.is_new_arrival, p.is_active, p.variant_label, p.created_at,
         b.name AS brand_name, b.slug AS brand_slug,
         c.slug AS category_slug, c.name AS category_name,
         s.slug AS subcategory_slug, s.name AS subcategory_name,
         (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image,
         (SELECT alt FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_alt,
         EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id) AS has_variants
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    JOIN categories c ON c.id = p.category_id
    JOIN subcategories s ON s.id = p.subcategory_id`;

export function mapCard(r: Row): ProductCardData {
  return {
    id: Number(r.id),
    sku: String(r.sku),
    slug: String(r.slug),
    name: String(r.name),
    shortDescription: String(r.short_description ?? ""),
    brandName: String(r.brand_name),
    brandSlug: String(r.brand_slug),
    categorySlug: String(r.category_slug),
    categoryName: String(r.category_name),
    subcategorySlug: String(r.subcategory_slug),
    subcategoryName: String(r.subcategory_name),
    originalPrice: Number(r.original_price),
    sellingPrice: Number(r.selling_price),
    discountPercent: Number(r.discount_percent),
    stock: Number(r.stock_quantity),
    lowStockThreshold: Number(r.low_stock_threshold),
    availability: r.availability as ProductCardData["availability"],
    ratingAvg: Number(r.rating_avg),
    ratingCount: Number(r.rating_count),
    demoReviewCount: Number(r.demo_review_count),
    isFeatured: Boolean(r.is_featured),
    isNewArrival: Boolean(r.is_new_arrival),
    isActive: Boolean(r.is_active),
    hasVariants: Boolean(r.has_variants),
    variantLabel: String(r.variant_label ?? ""),
    image: (r.image as string | null) ?? null,
    imageAlt: String(r.image_alt ?? r.name ?? ""),
    createdAt: String(r.created_at),
  };
}

const parseJson = <T,>(value: unknown, fallback: T): T => {
  try {
    return JSON.parse(String(value)) as T;
  } catch {
    return fallback;
  }
};

// ---------------------------------------------------------------- categories & brands

/** Categories with their subcategories and live product counts (memoised per request). */
export const getCategories = cache(async (): Promise<Category[]> => {
  const [cats, subs] = await Promise.all([
    db().all<Row>(`
      SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
        FROM categories c ORDER BY c.sort_order, c.id`),
    db().all<Row>(`
      SELECT s.*, (SELECT COUNT(*) FROM products p WHERE p.subcategory_id = s.id AND p.is_active = 1) AS product_count
        FROM subcategories s ORDER BY s.sort_order, s.id`),
  ]);
  return cats.map((c) => ({
    id: Number(c.id),
    slug: String(c.slug),
    name: String(c.name),
    tagline: String(c.tagline),
    description: String(c.description),
    image: String(c.image),
    accent: String(c.accent),
    productCount: Number(c.product_count),
    subcategories: subs
      .filter((s) => Number(s.category_id) === Number(c.id))
      .map((s) => ({ id: Number(s.id), slug: String(s.slug), name: String(s.name), productCount: Number(s.product_count) })),
  }));
});

export async function getCategory(slug: string): Promise<Category | null> {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

export const getBrands = cache(async (): Promise<Array<{ id: number; slug: string; name: string }>> => {
  return db().all<{ id: number; slug: string; name: string }>("SELECT id, slug, name FROM brands ORDER BY name");
});

// ---------------------------------------------------------------- listing, search & filters

export type SortKey = "relevance" | "popular" | "price_asc" | "price_desc" | "rating" | "newest" | "discount";

export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "relevance", label: "Relevance" },
  { value: "popular", label: "Popularity" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Customer rating" },
  { value: "discount", label: "Biggest discount" },
  { value: "newest", label: "Newest first" },
];

export type ProductQuery = {
  q?: string;
  category?: string;
  sub?: string;
  brands?: string[];
  /** Rupees. */
  min?: number;
  max?: number;
  rating?: number;
  inStock?: boolean;
  sale?: boolean;
  featured?: boolean;
  newArrivals?: boolean;
  sort?: SortKey;
  page?: number;
  perPage?: number;
  includeInactive?: boolean;
  /** Internal: exact/prefix SKU lookup used when the search text looks like a SKU. */
  skuPrefix?: string;
  /** Set false to skip the filter-sidebar counts (product rails, suggestions). */
  facets?: boolean;
};

export type Facet = { slug: string; name: string; count: number };

export type ProductListResult = {
  items: ProductCardData[];
  total: number;
  page: number;
  pageCount: number;
  perPage: number;
  /** True when no product matched every search word and results were broadened. */
  relaxed: boolean;
  facets: { brands: Facet[]; categories: Facet[]; subcategories: Facet[]; price: { min: number; max: number } };
};

/**
 * Turn free text into a safe FTS5 query: every word becomes a quoted prefix term.
 * Punctuated words stay together as a phrase ("wi-fi" → "wi fi"*) instead of
 * turning into loose prefixes that match "with" or "fit".
 */
export function buildMatch(q: string, mode: "and" | "or" = "and"): string | null {
  const terms = q
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 8);
  if (!terms.length) return null;
  return terms.map((t) => `"${t}"*`).join(mode === "and" ? " " : " OR ");
}

type Filter = keyof Pick<ProductQuery, "category" | "sub" | "brands" | "min" | "max">;

function whereClause(query: ProductQuery, except: Filter[] = []) {
  const clauses: string[] = [];
  const params: Record<string, string | number | null> = {};
  if (!query.includeInactive) clauses.push("p.is_active = 1");
  if (query.skuPrefix) {
    clauses.push("(p.sku LIKE @skuPrefix OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.sku LIKE @skuPrefix))");
    params.skuPrefix = `${query.skuPrefix}%`;
  }
  if (query.category && !except.includes("category")) {
    clauses.push("c.slug = @category");
    params.category = query.category;
  }
  if (query.sub && !except.includes("sub")) {
    clauses.push("s.slug = @sub");
    params.sub = query.sub;
  }
  if (query.brands?.length && !except.includes("brands")) {
    const keys = query.brands.map((b, i) => {
      params[`brand${i}`] = b;
      return `@brand${i}`;
    });
    clauses.push(`b.slug IN (${keys.join(", ")})`);
  }
  if (query.min != null && !except.includes("min")) {
    clauses.push("p.selling_price >= @min");
    params.min = Math.round(query.min * 100);
  }
  if (query.max != null && !except.includes("max")) {
    clauses.push("p.selling_price <= @max");
    params.max = Math.round(query.max * 100);
  }
  if (query.rating) {
    clauses.push("p.rating_avg >= @rating");
    params.rating = query.rating;
  }
  if (query.inStock) clauses.push("p.stock_quantity > 0");
  if (query.sale) clauses.push("p.selling_price < p.original_price");
  if (query.featured) clauses.push("p.is_featured = 1");
  if (query.newArrivals) clauses.push("p.is_new_arrival = 1");
  return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

const FROM = `
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    JOIN categories c ON c.id = p.category_id
    JOIN subcategories s ON s.id = p.subcategory_id`;

const FTS_JOIN = `
    JOIN (SELECT rowid AS pid, bm25(product_search, 10.0, 6.0, 3.0, 4.0, 5.0, 1.0) AS rank
            FROM product_search WHERE product_search MATCH @match) fts ON fts.pid = p.id`;

function orderBy(sort: SortKey, hasQuery: boolean): string {
  const tail = "p.id DESC";
  const stockFirst = "(p.stock_quantity = 0) ASC";
  switch (sort) {
    case "price_asc":
      return `${stockFirst}, p.selling_price ASC, ${tail}`;
    case "price_desc":
      return `${stockFirst}, p.selling_price DESC, ${tail}`;
    case "rating":
      return `${stockFirst}, p.rating_avg DESC, p.rating_count DESC, ${tail}`;
    case "newest":
      return `${stockFirst}, p.created_at DESC, ${tail}`;
    case "discount":
      return `${stockFirst}, p.discount_percent DESC, p.selling_price DESC, ${tail}`;
    case "relevance":
      if (hasQuery) return `${stockFirst}, fts.rank ASC, p.rating_count DESC, ${tail}`;
      return `${stockFirst}, p.is_featured DESC, p.rating_count DESC, ${tail}`;
    default:
      return `${stockFirst}, p.is_featured DESC, p.rating_count DESC, p.rating_avg DESC, ${tail}`;
  }
}

const SKU_LIKE = /^[a-z0-9]{2,}(?:-[a-z0-9]+)+$/i;

export async function listProducts(query: ProductQuery): Promise<ProductListResult> {
  // Shoppers and admins can paste a SKU (e.g. "EL-CAM-002"): match it exactly before full-text search.
  const text = query.q?.trim() ?? "";
  if (text && SKU_LIKE.test(text) && !query.skuPrefix) {
    const bySku = await listProducts({ ...query, q: undefined, skuPrefix: text.toUpperCase() });
    if (bySku.total > 0) return bySku;
  }
  const perPage = Math.min(60, Math.max(1, query.perPage ?? 24));
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const hasQuery = Boolean(query.q?.trim());
  let match = hasQuery ? buildMatch(query.q!) : null;
  let relaxed = false;
  const sort: SortKey = query.sort ?? (hasQuery ? "relevance" : "popular");

  const run = async (m: string | null) => {
    const ftsJoin = m ? FTS_JOIN : "";
    const where = whereClause(query);
    const params = { ...where.params, ...(m ? { match: m } : {}) };
    const total = (await db().get<{ n: number }>(`SELECT COUNT(*) AS n ${FROM} ${ftsJoin} ${where.sql}`, params))?.n ?? 0;
    return { ftsJoin, where, params, total };
  };

  let state = await run(match);
  if (hasQuery && match && state.total === 0) {
    const broader = buildMatch(query.q!, "or");
    if (broader && broader !== match) {
      const retry = await run(broader);
      if (retry.total > 0) {
        match = broader;
        state = retry;
        relaxed = true;
      }
    }
  }

  const pageCount = Math.max(1, Math.ceil(state.total / perPage));
  const safePage = Math.min(page, pageCount);
  const facet = (groupSql: string, except: Filter[]) => {
    const w = whereClause(query, except);
    return db().all<{ slug: string; name: string; count: number }>(groupSql.replace("{FROM}", `${FROM} ${state.ftsJoin} ${w.sql}`), {
      ...w.params,
      ...(match ? { match } : {}),
    });
  };

  const noFacets = () => Promise.resolve([] as Array<{ slug: string; name: string; count: number }>);
  const withFacets = query.facets !== false;
  const [rows, brands, categories, subcategories, priceRows] = await Promise.all([
    db().all<Row>(`${CARD_SELECT} ${state.ftsJoin} ${state.where.sql} ORDER BY ${orderBy(sort, Boolean(match))} LIMIT @limit OFFSET @offset`, {
      ...state.params,
      limit: perPage,
      offset: (safePage - 1) * perPage,
    }),
    withFacets ? facet("SELECT b.slug, b.name, COUNT(*) AS count {FROM} GROUP BY b.id ORDER BY b.name", ["brands"]) : noFacets(),
    withFacets ? facet("SELECT c.slug, c.name, COUNT(*) AS count {FROM} GROUP BY c.id ORDER BY c.sort_order", ["category", "sub"]) : noFacets(),
    withFacets && query.category ? facet("SELECT s.slug, s.name, COUNT(*) AS count {FROM} GROUP BY s.id ORDER BY s.sort_order", ["sub"]) : noFacets(),
    withFacets ? facet("SELECT MIN(p.selling_price) AS slug, MAX(p.selling_price) AS name, COUNT(*) AS count {FROM}", ["min", "max"]) : noFacets(),
  ]);
  const priceRow = priceRows[0];

  return {
    items: rows.map(mapCard),
    total: state.total,
    page: safePage,
    pageCount,
    perPage,
    relaxed,
    facets: {
      brands,
      categories,
      subcategories,
      price: { min: Number(priceRow?.slug ?? 0), max: Number(priceRow?.name ?? 0) },
    },
  };
}

export async function getProductsByIds(ids: number[]): Promise<ProductCardData[]> {
  if (!ids.length) return [];
  const rows = await db().all<Row>(`${CARD_SELECT} WHERE p.id IN (${ids.map(() => "?").join(",")})`, ids);
  const byId = new Map(rows.map((r) => [Number(r.id), mapCard(r)]));
  return ids.map((id) => byId.get(id)).filter((p): p is ProductCardData => Boolean(p));
}

export async function productRail(kind: "featured" | "deals" | "new" | "top_rated" | "category", limit = 10, categorySlug?: string): Promise<ProductCardData[]> {
  const base: ProductQuery = { perPage: limit, facets: false };
  const query: Record<typeof kind, ProductQuery> = {
    featured: { ...base, featured: true, sort: "popular" },
    deals: { ...base, sale: true, inStock: true, sort: "discount" },
    new: { ...base, newArrivals: true, sort: "newest" },
    top_rated: { ...base, inStock: true, sort: "rating" },
    category: { ...base, category: categorySlug, sort: "popular" },
  };
  return (await listProducts(query[kind])).items;
}

// ---------------------------------------------------------------- product detail

async function variantsFor(productId: number, originalPrice: number, sellingPrice: number): Promise<ProductVariant[]> {
  const rows = await db().all<Row>("SELECT * FROM product_variants WHERE product_id = ? ORDER BY sort_order, id", [productId]);
  return rows.map((v) => {
    const hasOwnPrice = v.selling_price != null;
    const op = hasOwnPrice ? Number(v.original_price) : originalPrice;
    const sp = hasOwnPrice ? Number(v.selling_price) : sellingPrice;
    return {
      id: Number(v.id),
      sku: String(v.sku),
      name: String(v.name),
      originalPrice: op,
      sellingPrice: sp,
      discountPercent: discountPercent(op, sp),
      hasOwnPrice,
      stock: Number(v.stock_quantity),
    };
  });
}

async function detailFrom(row: Row): Promise<ProductDetail> {
  const card = mapCard(row);
  const [images, variants] = await Promise.all([
    db().all<{ url: string; alt: string }>("SELECT url, alt FROM product_images WHERE product_id = ? ORDER BY sort_order, id", [card.id]),
    variantsFor(card.id, card.originalPrice, card.sellingPrice),
  ]);
  return {
    ...card,
    description: String(row.description ?? ""),
    highlights: parseJson<string[]>(row.highlights, []),
    specifications: parseJson<Array<{ label: string; value: string }>>(row.specifications, []),
    tags: parseJson<string[]>(row.tags, []),
    images,
    variants,
    source: row.source as "seed" | "admin",
    updatedAt: String(row.updated_at),
    brandId: Number(row.brand_id),
    categoryId: Number(row.category_id),
    subcategoryId: Number(row.subcategory_id),
  };
}

const DETAIL_SELECT = CARD_SELECT.replace(
  "SELECT p.id,",
  "SELECT p.description, p.highlights, p.specifications, p.tags, p.source, p.updated_at, p.brand_id, p.category_id, p.subcategory_id, p.id,",
);

/** Memoised per request, so metadata and the page share one lookup. */
export const getProductBySlug = cache(async (slug: string, includeInactive = false): Promise<ProductDetail | null> => {
  const row = await db().get<Row>(`${DETAIL_SELECT} WHERE p.slug = ?`, [slug]);
  if (!row || (!includeInactive && !row.is_active)) return null;
  return detailFrom(row);
});

export async function getProductById(id: number): Promise<ProductDetail | null> {
  const row = await db().get<Row>(`${DETAIL_SELECT} WHERE p.id = ?`, [id]);
  return row ? detailFrom(row) : null;
}

export async function getRelatedProducts(product: Pick<ProductDetail, "id" | "subcategorySlug" | "categorySlug">, limit = 8): Promise<ProductCardData[]> {
  const rows = await db().all<Row>(
    `${CARD_SELECT}
      WHERE p.is_active = 1 AND p.id <> @id AND c.slug = @category
      ORDER BY (s.slug = @sub) DESC, (p.stock_quantity = 0) ASC, p.rating_count DESC
      LIMIT @limit`,
    { id: product.id, category: product.categorySlug, sub: product.subcategorySlug, limit },
  );
  return rows.map(mapCard);
}

// ---------------------------------------------------------------- banners & suggestions

export async function getBanners(placement?: Banner["placement"], opts: { includeInactive?: boolean; categorySlug?: string } = {}): Promise<Banner[]> {
  const now = new Date().toISOString();
  const clauses: string[] = [];
  const params: Record<string, string> = { now };
  if (placement) {
    clauses.push("placement = @placement");
    params.placement = placement;
  }
  if (opts.categorySlug) {
    clauses.push("category_slug = @category");
    params.category = opts.categorySlug;
  }
  if (!opts.includeInactive) {
    clauses.push("is_active = 1 AND (starts_at IS NULL OR starts_at <= @now) AND (ends_at IS NULL OR ends_at >= @now)");
  }
  const rows = await db().all<Row>(`SELECT * FROM banners ${clauses.length ? "WHERE " + clauses.join(" AND ") : ""} ORDER BY placement, sort_order, id`, params);
  return rows.map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    placement: r.placement as Banner["placement"],
    categorySlug: (r.category_slug as string | null) ?? null,
    eyebrow: String(r.eyebrow),
    title: String(r.title),
    subtitle: String(r.subtitle),
    ctaLabel: String(r.cta_label),
    ctaHref: String(r.cta_href),
    image: String(r.image),
    theme: r.theme as "dark" | "light",
    isActive: Boolean(r.is_active),
    startsAt: (r.starts_at as string | null) ?? null,
    endsAt: (r.ends_at as string | null) ?? null,
    sortOrder: Number(r.sort_order),
  }));
}

export type Suggestion = { slug: string; name: string; image: string | null; price: number; category: string };

export async function searchSuggestions(q: string, limit = 6): Promise<Suggestion[]> {
  if (q.trim().length < 2) return [];
  return (await listProducts({ q, perPage: limit, sort: "relevance", facets: false })).items.map((p) => ({
    slug: p.slug,
    name: p.name,
    image: p.image,
    price: p.sellingPrice,
    category: p.categoryName,
  }));
}
