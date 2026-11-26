import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, FlaskConical, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getProductBySlug, getRelatedProducts } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { getReviews, getUserReview, ratingBreakdown, type ReviewSort } from "@/lib/data/reviews";
import { formatDate, relativeDays } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { SHIPPING_RULES } from "@/lib/pricing";
import { Breadcrumbs } from "@/components/store/listing/ProductListing";
import { ProductGallery } from "@/components/store/product/ProductGallery";
import { PurchasePanel } from "@/components/store/product/PurchasePanel";
import { ReviewForm } from "@/components/store/product/ReviewForm";
import { ProductRail } from "@/components/store/ProductRail";
import { RatingSummary, Stars } from "@/components/ui/Rating";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ reviews?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Product not found" };
  return { title: p.name, description: p.shortDescription, openGraph: { images: p.images[0]?.url ? [p.images[0].url] : [] } };
}

function deliveryDate(days: number) {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { reviews: reviewSortParam } = await searchParams;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const user = await getCurrentUser();
  const reviewSort: ReviewSort = reviewSortParam === "highest" || reviewSortParam === "lowest" ? reviewSortParam : "recent";
  const [wishlistIds, reviews, breakdown, myReview, related] = await Promise.all([
    getWishlistIds(user?.id),
    getReviews(product.id, reviewSort, 20),
    ratingBreakdown(product.id),
    user ? getUserReview(product.id, user.id) : Promise.resolve(null),
    getRelatedProducts(product, 10),
  ]);
  const deliveryDays = product.categorySlug === "groceries" ? 2 : product.categorySlug === "electronics" ? 3 : 4;

  return (
    <div className="container-page py-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: product.categoryName, href: `/category/${product.categorySlug}` },
          { label: product.subcategoryName, href: `/category/${product.categorySlug}?sub=${product.subcategorySlug}` },
          { label: product.name },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
        <ProductGallery
          images={product.images}
          name={product.name}
          categorySlug={product.categorySlug}
          badge={product.discountPercent > 0 ? <span className="badge bg-rose-600 px-2 py-1 text-xs text-white">{product.discountPercent}% off</span> : undefined}
        />

        <div>
          <Link href={`/search?brand=${product.brandSlug}`} className="text-sm font-bold uppercase tracking-wider text-brand-700 hover:underline">
            {product.brandName}
          </Link>
          <h1 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <RatingSummary avg={product.ratingAvg} count={product.ratingCount} demoCount={product.demoReviewCount} />
            <a href="#reviews" className="text-xs font-semibold text-brand-700 hover:underline">
              Read reviews
            </a>
            {product.isNewArrival && <span className="badge bg-brand-700 text-white">New arrival</span>}
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">{product.shortDescription}</p>

          <div className="mt-6 border-t border-slate-200 pt-6">
            <PurchasePanel
              productId={product.id}
              originalPrice={product.originalPrice}
              sellingPrice={product.sellingPrice}
              stock={product.stock}
              lowStockThreshold={product.lowStockThreshold}
              variantLabel={product.variantLabel}
              variants={product.variants}
              wishlisted={wishlistIds.has(product.id)}
              signedIn={Boolean(user)}
            />
          </div>

          <ul className="mt-6 grid gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-slate-200 sm:grid-cols-3">
            <li className="flex gap-2.5">
              <Truck size={18} className="shrink-0 text-brand-700" />
              <span>
                <strong className="block text-slate-900">Delivery by {deliveryDate(deliveryDays)}</strong>
                <span className="text-xs text-slate-500">Free above {formatINR(SHIPPING_RULES.freeShippingThreshold)}</span>
              </span>
            </li>
            <li className="flex gap-2.5">
              <RotateCcw size={18} className="shrink-0 text-brand-700" />
              <span>
                <strong className="block text-slate-900">{product.categorySlug === "groceries" ? "Replacement only" : "7-day returns"}</strong>
                <span className="text-xs text-slate-500">{product.categorySlug === "clothing" ? "15-day size exchange" : "Hassle-free pickup"}</span>
              </span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck size={18} className="shrink-0 text-brand-700" />
              <span>
                <strong className="block text-slate-900">Secure checkout</strong>
                <span className="text-xs text-slate-500">COD or test-mode online payment</span>
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card p-6">
          <h2 className="text-lg font-extrabold text-slate-900">About this product</h2>
          <ul className="mt-4 space-y-2">
            {product.highlights.map((h) => (
              <li key={h} className="flex gap-2.5 text-sm text-slate-700">
                <BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                {h}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm leading-7 text-slate-600">{product.description}</p>
          {product.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {product.tags.map((t) => (
                <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-brand-50 hover:text-brand-800">
                  #{t}
                </Link>
              ))}
            </div>
          )}
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-extrabold text-slate-900">Specifications</h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            {[...product.specifications, { label: "Brand", value: product.brandName }, { label: "SKU", value: product.sku }].map((s) => (
              <div key={s.label} className="grid grid-cols-[40%_60%] gap-3 py-2.5">
                <dt className="text-slate-500">{s.label}</dt>
                <dd className="font-medium text-slate-800">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section id="reviews" className="mt-12 scroll-mt-32">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="section-title">Ratings &amp; reviews</h2>
          <div className="flex gap-1.5 text-sm">
            {(["recent", "highest", "lowest"] as const).map((s) => (
              <Link key={s} href={`/product/${product.slug}?reviews=${s}#reviews`} scroll={false} className={`chip py-1 ${reviewSort === s ? "chip-active" : ""}`}>
                {s === "recent" ? "Most recent" : s === "highest" ? "Highest rated" : "Lowest rated"}
              </Link>
            ))}
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <span className="text-4xl font-extrabold text-slate-900">{product.ratingCount ? product.ratingAvg.toFixed(1) : "—"}</span>
                <div>
                  <Stars value={product.ratingAvg} size={18} />
                  <p className="mt-0.5 text-xs text-slate-500">
                    {product.ratingCount} rating{product.ratingCount === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5">
                {([5, 4, 3, 2, 1] as const).map((n) => {
                  const count = breakdown[n];
                  const pct = product.ratingCount ? Math.round((count / product.ratingCount) * 100) : 0;
                  return (
                    <li key={n} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="w-6">{n}★</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <span className={`block h-full rounded-full ${n >= 4 ? "bg-emerald-500" : n === 3 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-8 text-right tabular-nums">{count}</span>
                    </li>
                  );
                })}
              </ul>
              {product.demoReviewCount > 0 && (
                <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 ring-1 ring-amber-200">
                  <FlaskConical size={16} className="shrink-0" />
                  {product.demoReviewCount === product.ratingCount
                    ? "All reviews shown are demonstration reviews generated for this demo store — they are not genuine customer feedback."
                    : `${product.demoReviewCount} of ${product.ratingCount} reviews are demonstration reviews, not genuine customer feedback.`}
                </p>
              )}
            </div>
            <div className="card p-5">
              <h3 className="font-bold text-slate-900">{myReview ? "Edit your review" : "Review this product"}</h3>
              {user ? (
                <div className="mt-3">
                  <ReviewForm productId={product.id} existing={myReview} />
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-600">
                  <Link href={`/login?next=/product/${product.slug}%23reviews`} className="font-semibold text-brand-700 hover:underline">
                    Sign in
                  </Link>{" "}
                  to share your experience with other shoppers.
                </p>
              )}
            </div>
          </div>
          <div className="space-y-3">
            {reviews.length === 0 && <p className="card p-6 text-sm text-slate-500">No reviews yet. Be the first to review this product.</p>}
            {reviews.map((r) => (
              <article key={r.id} className="card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold text-white ${r.rating >= 4 ? "bg-emerald-600" : r.rating === 3 ? "bg-amber-500" : "bg-rose-500"}`}>
                    {r.rating}★
                  </span>
                  <h3 className="font-semibold text-slate-900">{r.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-700">{r.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{r.displayName}</span>
                  <span>·</span>
                  <time dateTime={r.createdAt} title={formatDate(r.createdAt)}>
                    {relativeDays(r.createdAt)}
                  </time>
                  {r.isDemo ? (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">Demo review</span>
                  ) : r.isVerifiedPurchase ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      <BadgeCheck size={12} /> Verified purchase
                    </span>
                  ) : (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">Customer review</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-12">
        <ProductRail title="You may also like" subtitle={`More from ${product.categoryName}`} href={`/category/${product.categorySlug}`} products={related} wishlistIds={wishlistIds} signedIn={Boolean(user)} />
      </div>
    </div>
  );
}
