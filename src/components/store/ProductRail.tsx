import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ProductCardData } from "@/lib/data/types";
import { ProductCard } from "./ProductCard";

export function SectionHeader({ title, subtitle, href, linkLabel = "View all", extra }: { title: string; subtitle?: string; href?: string; linkLabel?: string; extra?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="section-title flex flex-wrap items-center gap-3">
          {title}
          {extra}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900">
          {linkLabel} <ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function ProductRail({
  title,
  subtitle,
  href,
  products,
  wishlistIds,
  signedIn,
  extra,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  products: ProductCardData[];
  wishlistIds: Set<number>;
  signedIn: boolean;
  extra?: React.ReactNode;
}) {
  if (!products.length) return null;
  return (
    <section>
      <SectionHeader title={title} subtitle={subtitle} href={href} extra={extra} />
      <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0">
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-[24%] lg:w-[19%]">
            <ProductCard product={p} wishlisted={wishlistIds.has(p.id)} signedIn={signedIn} />
          </div>
        ))}
      </div>
    </section>
  );
}
