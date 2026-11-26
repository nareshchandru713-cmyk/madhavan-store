import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { getBanners, listProducts } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { parseListingParams, type RawParams } from "@/lib/listing-params";
import { Countdown } from "@/components/store/Countdown";
import { PromoBanner } from "@/components/store/PromoBanner";
import { Breadcrumbs, ProductListing } from "@/components/store/listing/ProductListing";

export const metadata: Metadata = { title: "Today's deals" };

export default async function DealsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const parsed = parseListingParams(sp);
  const query = { ...parsed, sale: true, sort: parsed.sort ?? ("discount" as const) };
  const [result, heroBanners, wishlistIds] = await Promise.all([listProducts(query), getBanners("hero"), getWishlistIds(user?.id)]);
  const sale = heroBanners.find((b) => b.slug.startsWith("hero-") && b.ctaHref === "/deals");

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Today's deals" }]} />
      {sale && (
        <div className="mb-6">
          <PromoBanner banner={sale} size="wide" headingLevel="h2" />
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Today&apos;s deals</h1>
        <Countdown />
      </div>
      <ProductListing basePath="/deals" sp={sp} query={query} result={result} wishlistIds={wishlistIds} signedIn={Boolean(user)} showCategories lockSale />
    </div>
  );
}
