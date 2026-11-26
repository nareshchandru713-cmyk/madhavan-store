import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getBrands, listProducts } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { parseListingParams, type RawParams } from "@/lib/listing-params";
import { Breadcrumbs, ProductListing } from "@/components/store/listing/ProductListing";

type Props = { searchParams: Promise<RawParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = parseListingParams(await searchParams).q;
  return { title: q ? `Search results for “${q}”` : "All products" };
}

const POPULAR = ["smartphone", "headphones", "basmati rice", "atta", "hoodie", "running shoes", "detergent", "kadai", "toor dal", "smartwatch"];

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const query = parseListingParams(sp);
  const [result, brands, wishlistIds] = await Promise.all([listProducts(query), getBrands(), getWishlistIds(user?.id)]);
  const brandName = query.brands?.length === 1 ? brands.find((b) => b.slug === query.brands![0])?.name : undefined;
  const heading = query.q ? `Results for “${query.q}”` : brandName ? `${brandName}` : query.featured ? "Featured products" : "All products";

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: query.q ? "Search" : "All products" }]} />
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{heading}</h1>
        {!query.q && <p className="mt-1 text-sm text-slate-500">Browse the full catalogue across electronics, clothing, groceries and household.</p>}
      </div>
      <ProductListing
        basePath="/search"
        sp={sp}
        query={query}
        result={result}
        wishlistIds={wishlistIds}
        signedIn={Boolean(user)}
        showCategories
        emptyHint={
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Popular searches</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {POPULAR.map((term) => (
                <Link key={term} href={`/search?q=${encodeURIComponent(term)}`} className="chip">
                  {term}
                </Link>
              ))}
            </div>
          </div>
        }
      />
    </div>
  );
}
