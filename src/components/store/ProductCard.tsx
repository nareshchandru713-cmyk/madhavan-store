import Link from "next/link";
import type { ProductCardData } from "@/lib/data/types";
import { ProductImage } from "@/components/ui/ProductImage";
import { Price } from "@/components/ui/Price";
import { RatingSummary } from "@/components/ui/Rating";
import { QuickAddButton } from "./QuickAddButton";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({
  product,
  wishlisted = false,
  signedIn = false,
  priority = false,
}: {
  product: ProductCardData;
  wishlisted?: boolean;
  signedIn?: boolean;
  priority?: boolean;
}) {
  const outOfStock = product.stock <= 0;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
      <Link href={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-slate-100" aria-label={product.name}>
        <ProductImage
          src={product.image}
          alt={product.imageAlt}
          categorySlug={product.categorySlug}
          priority={priority}
          className={`transition duration-300 group-hover:scale-[1.03] ${outOfStock ? "opacity-60 grayscale" : ""}`}
        />
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          {product.discountPercent > 0 && <span className="badge bg-rose-600 text-white">{product.discountPercent}% off</span>}
          {product.isNewArrival && <span className="badge bg-brand-700 text-white">New</span>}
          {outOfStock && <span className="badge bg-slate-800 text-white">Out of stock</span>}
          {!outOfStock && product.availability === "low_stock" && !product.hasVariants && (
            <span className="badge bg-amber-100 text-amber-800">Only {product.stock} left</span>
          )}
        </div>
      </Link>
      <div className="absolute right-2.5 top-2.5">
        <WishlistButton productId={product.id} initial={wishlisted} signedIn={signedIn} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{product.brandName}</p>
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-800">
          <Link href={`/product/${product.slug}`} className="hover:text-brand-700">
            {product.name}
          </Link>
        </h3>
        <RatingSummary avg={product.ratingAvg} count={product.ratingCount} demoCount={product.demoReviewCount} compact />
        <div className="mt-auto pt-1">
          <Price sellingPrice={product.sellingPrice} originalPrice={product.originalPrice} size="sm" />
          {product.hasVariants && <p className="text-[11px] text-slate-500">{product.variantLabel || "More"} options available</p>}
        </div>
        <div className="pt-1.5">
          <QuickAddButton productId={product.id} hasVariants={product.hasVariants} slug={product.slug} outOfStock={outOfStock} />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  wishlistIds,
  signedIn,
  columns = "default",
}: {
  products: ProductCardData[];
  wishlistIds: Set<number>;
  signedIn: boolean;
  columns?: "default" | "wide";
}) {
  return (
    <div
      className={`grid grid-cols-2 gap-3 sm:gap-4 ${
        columns === "wide" ? "md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" : "md:grid-cols-3 xl:grid-cols-4"
      }`}
    >
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} wishlisted={wishlistIds.has(p.id)} signedIn={signedIn} priority={i < 4} />
      ))}
    </div>
  );
}
