import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, SearchX, X } from "lucide-react";
import { SORT_OPTIONS, type ProductListResult, type ProductQuery } from "@/lib/data/catalog";
import { listingHref, type RawParams } from "@/lib/listing-params";
import { formatINR } from "@/lib/money";
import { ProductGrid } from "@/components/store/ProductCard";
import { FilterPanel, MobileFilterButton, SortSelect } from "./FilterPanel";

function Pagination({ basePath, sp, page, pageCount }: { basePath: string; sp: RawParams; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const href = (p: number) => listingHref(basePath, sp, { page: p > 1 ? String(p) : null });
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 && (
        <Link href={href(page - 1)} className="btn-outline px-3 py-2" aria-label="Previous page" scroll>
          <ChevronLeft size={16} />
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
          <Link
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={`grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-semibold ${p === page ? "bg-brand-700 text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pageCount && (
        <Link href={href(page + 1)} className="btn-outline px-3 py-2" aria-label="Next page">
          <ChevronRight size={16} />
        </Link>
      )}
    </nav>
  );
}

function ActiveFilters({ basePath, sp, query, result, lockSale }: { basePath: string; sp: RawParams; query: ProductQuery; result: ProductListResult; lockSale?: boolean }) {
  const chips: Array<{ label: string; href: string }> = [];
  if (query.sub) {
    const name = result.facets.subcategories.find((s) => s.slug === query.sub)?.name ?? query.sub;
    chips.push({ label: name, href: listingHref(basePath, sp, { sub: null }) });
  }
  for (const b of query.brands ?? []) {
    const name = result.facets.brands.find((x) => x.slug === b)?.name ?? b;
    chips.push({ label: name, href: listingHref(basePath, sp, { brand: (query.brands ?? []).filter((x) => x !== b) }) });
  }
  if (query.min != null || query.max != null) {
    const label =
      query.min != null && query.max != null
        ? `${formatINR(query.min * 100)} – ${formatINR(query.max * 100)}`
        : query.min != null
          ? `Above ${formatINR(query.min * 100)}`
          : `Under ${formatINR(query.max! * 100)}`;
    chips.push({ label, href: listingHref(basePath, sp, { min: null, max: null }) });
  }
  if (query.rating) chips.push({ label: `${query.rating}★ & above`, href: listingHref(basePath, sp, { rating: null }) });
  if (query.inStock) chips.push({ label: "In stock", href: listingHref(basePath, sp, { stock: null }) });
  if (query.sale && !lockSale) chips.push({ label: "On sale", href: listingHref(basePath, sp, { sale: null }) });
  if (query.featured) chips.push({ label: "Featured", href: listingHref(basePath, sp, { featured: null }) });
  if (!chips.length) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <Link key={c.label} href={c.href} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100">
          {c.label} <X size={12} />
        </Link>
      ))}
    </div>
  );
}

export function ProductListing({
  basePath,
  sp,
  query,
  result,
  wishlistIds,
  signedIn,
  showCategories = false,
  lockSale = false,
  emptyHint,
}: {
  basePath: string;
  sp: RawParams;
  query: ProductQuery;
  result: ProductListResult;
  wishlistIds: Set<number>;
  signedIn: boolean;
  showCategories?: boolean;
  lockSale?: boolean;
  emptyHint?: React.ReactNode;
}) {
  const filterProps = {
    brands: result.facets.brands,
    subcategories: result.facets.subcategories,
    categories: result.facets.categories,
    showCategories,
    price: result.facets.price,
    lockSale,
  };
  const sortOptions = SORT_OPTIONS.filter((o) => o.value !== "relevance" || query.q);
  const sortValue = query.sort ?? (query.q ? "relevance" : "popular");
  const from = result.total ? (result.page - 1) * result.perPage + 1 : 0;
  const to = Math.min(result.total, result.page * result.perPage);

  return (
    <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="card sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto p-4">
          <Suspense>
            <FilterPanel {...filterProps} />
          </Suspense>
        </div>
      </aside>
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600" aria-live="polite">
            {result.total ? (
              <>
                Showing <strong className="text-slate-900">{from}–{to}</strong> of <strong className="text-slate-900">{result.total}</strong> products
              </>
            ) : (
              "No products found"
            )}
          </p>
          <div className="flex items-center gap-2">
            <Suspense>
              <MobileFilterButton {...filterProps} />
              <SortSelect options={sortOptions} value={sortValue} />
            </Suspense>
          </div>
        </div>
        {result.relaxed && query.q && (
          <p className="mb-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
            No products matched every word in “{query.q}”, so we&apos;re showing products that match some of them.
          </p>
        )}
        <ActiveFilters basePath={basePath} sp={sp} query={query} result={result} lockSale={lockSale} />
        {result.items.length ? (
          <ProductGrid products={result.items} wishlistIds={wishlistIds} signedIn={signedIn} />
        ) : (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <SearchX size={40} className="text-slate-300" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">No products match these filters</h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">Try removing a filter, widening the price range or searching for something else.</p>
            {emptyHint}
            <Link href={basePath + (query.q ? `?q=${encodeURIComponent(query.q)}` : "")} className="btn-primary mt-5">
              Clear filters
            </Link>
          </div>
        )}
        <Pagination basePath={basePath} sp={sp} page={result.page} pageCount={result.pageCount} />
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm">
      <ol className="flex flex-wrap items-center gap-1.5 text-slate-500">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={14} className="text-slate-300" />}
            {item.href ? (
              <Link href={item.href} className="hover:text-brand-700">
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-slate-800" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
