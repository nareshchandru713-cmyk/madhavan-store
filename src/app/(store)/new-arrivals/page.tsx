import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { getBanners, listProducts } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { parseListingParams, type RawParams } from "@/lib/listing-params";
import { PromoBanner } from "@/components/store/PromoBanner";
import { Breadcrumbs, ProductListing } from "@/components/store/listing/ProductListing";

export const metadata: Metadata = { title: "New arrivals" };

export default async function NewArrivalsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const parsed = parseListingParams(sp);
  const query = { ...parsed, newArrivals: true, sort: parsed.sort ?? ("newest" as const) };
  const [result, banners, wishlistIds] = await Promise.all([listProducts(query), getBanners("new_arrivals"), getWishlistIds(user?.id)]);
  const banner = banners[0];

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "New arrivals" }]} />
      {banner && (
        <div className="mb-6">
          <PromoBanner banner={{ ...banner, ctaHref: "#results", ctaLabel: "Browse below" }} size="wide" headingLevel="h2" />
        </div>
      )}
      <h1 id="results" className="mb-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        New arrivals
      </h1>
      <ProductListing basePath="/new-arrivals" sp={sp} query={query} result={result} wishlistIds={wishlistIds} signedIn={Boolean(user)} showCategories />
    </div>
  );
}
