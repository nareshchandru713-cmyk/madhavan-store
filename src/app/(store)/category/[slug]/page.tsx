import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getBanners, getCategory, listProducts } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { parseListingParams, type RawParams } from "@/lib/listing-params";
import { PromoBanner } from "@/components/store/PromoBanner";
import { Breadcrumbs, ProductListing } from "@/components/store/listing/ProductListing";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<RawParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  return category ? { title: `${category.name} — ${category.tagline}`, description: category.description } : { title: "Category not found" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await getCategory(slug);
  if (!category) notFound();

  const user = await getCurrentUser();
  const query = { ...parseListingParams(sp), category: slug };
  const [result, banners, wishlistIds] = await Promise.all([
    listProducts(query),
    getBanners("category", { categorySlug: slug }),
    getWishlistIds(user?.id),
  ]);
  const banner = banners[0];
  const activeSub = category.subcategories.find((s) => s.slug === query.sub);
  const basePath = `/category/${slug}`;

  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: category.name, href: activeSub ? basePath : undefined }, ...(activeSub ? [{ label: activeSub.name }] : [])]} />
      {banner && !query.q && !activeSub && (
        <div className="mb-6">
          <PromoBanner banner={banner} size="wide" headingLevel="h2" />
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{activeSub ? activeSub.name : category.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">{category.description}</p>
        </div>
      </div>
      <div className="scrollbar-none -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={basePath} className={`chip shrink-0 ${!query.sub ? "chip-active" : ""}`}>
          All {category.name.toLowerCase()} <span className="text-xs text-slate-400">{category.productCount}</span>
        </Link>
        {category.subcategories.map((s) => (
          <Link key={s.slug} href={`${basePath}?sub=${s.slug}`} className={`chip shrink-0 ${query.sub === s.slug ? "chip-active" : ""}`}>
            {s.name} <span className="text-xs text-slate-400">{s.productCount}</span>
          </Link>
        ))}
      </div>
      <ProductListing basePath={basePath} sp={sp} query={query} result={result} wishlistIds={wishlistIds} signedIn={Boolean(user)} />
    </div>
  );
}
