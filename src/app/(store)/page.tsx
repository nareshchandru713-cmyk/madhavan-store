import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getBanners, getBrands, getCategories, productRail } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { listAvailableCoupons } from "@/lib/data/coupons";
import { couponCardData } from "@/lib/format";
import { HeroCarousel } from "@/components/store/HeroCarousel";
import { PromoBanner } from "@/components/store/PromoBanner";
import { ProductRail, SectionHeader } from "@/components/store/ProductRail";
import { ProductGrid } from "@/components/store/ProductCard";
import { Countdown } from "@/components/store/Countdown";
import { CouponCard } from "@/components/store/CouponCard";

export default async function HomePage() {
  const user = await getCurrentUser();
  const signedIn = Boolean(user);

  const [wishlistIds, categories, hero, campaigns, categoryBanners, seasonalBanners, newArrivalBanners, allCoupons, brands, deals, featured, newArrivals, topRated] =
    await Promise.all([
      getWishlistIds(user?.id),
      getCategories(),
      getBanners("hero"),
      getBanners("campaign"),
      getBanners("category"),
      getBanners("seasonal"),
      getBanners("new_arrivals"),
      listAvailableCoupons(),
      getBrands(),
      productRail("deals", 12),
      productRail("featured", 8),
      productRail("new", 10),
      productRail("top_rated", 10),
    ]);
  const seasonal = seasonalBanners[0];
  const newArrivalBanner = newArrivalBanners[0];
  const coupons = allCoupons.slice(0, 4);
  const byCategory = await Promise.all(categories.map(async (c) => ({ category: c, products: await productRail("category", 10, c.slug) })));
  const railCopy: Record<string, { title: string; subtitle: string }> = {
    electronics: { title: "Best of electronics", subtitle: "Phones, audio, wearables and more" },
    clothing: { title: "Fashion picks", subtitle: "Everyday styles for men and women" },
    groceries: { title: "Pantry staples", subtitle: "Atta, rice, dals, oils, snacks and beverages" },
    household: { title: "Home essentials", subtitle: "Cleaning, kitchen, bath and décor" },
  };

  return (
    <div className="container-page space-y-12 py-6 sm:py-8">
      {/* Hero + campaigns */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        <HeroCarousel slides={hero} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {campaigns.slice(0, 2).map((b) => (
            <PromoBanner key={b.id} banner={b} size="compact" />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section aria-label="Shop by category">
        <SectionHeader title="Shop by category" subtitle="Four departments, hundreds of everyday essentials" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((c) => (
            <div key={c.slug} className="card group overflow-hidden">
              <Link href={`/category/${c.slug}`} className="block">
                <div className="aspect-[4/3] overflow-hidden" style={{ backgroundColor: c.accent + "14" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt={`${c.name} category`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <div className="flex items-center justify-between px-4 pt-3">
                  <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">{c.name}</h3>
                  <span className="text-xs font-semibold text-slate-500">{c.productCount} items</span>
                </div>
                <p className="px-4 text-xs text-slate-500 sm:text-sm">{c.tagline}</p>
              </Link>
              <div className="flex flex-wrap gap-1.5 p-4 pt-3">
                {c.subcategories.slice(0, 4).map((s) => (
                  <Link key={s.slug} href={`/category/${c.slug}?sub=${s.slug}`} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-800">
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <ProductRail
        title="Deals of the day"
        subtitle="The biggest discounts across the store"
        href="/deals"
        products={deals}
        wishlistIds={wishlistIds}
        signedIn={signedIn}
        extra={<Countdown />}
      />

      {/* Category promos */}
      <section className="grid gap-4 md:grid-cols-2">
        {categoryBanners.map((b) => (
          <PromoBanner key={b.id} banner={b} />
        ))}
      </section>

      <section>
        <SectionHeader title="Featured products" subtitle="Hand-picked bestsellers our shoppers love" href="/search?featured=1" />
        <ProductGrid products={featured} wishlistIds={wishlistIds} signedIn={signedIn} />
      </section>

      {seasonal && <PromoBanner banner={seasonal} size="wide" headingLevel="h2" />}

      {/* New arrivals */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
        {newArrivalBanner && (
          <Link href={newArrivalBanner.ctaHref} className="group relative hidden overflow-hidden rounded-3xl bg-indigo-900 lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={newArrivalBanner.image} alt="" className="absolute inset-0 h-full w-full object-cover object-[72%_center] transition duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/90 via-indigo-950/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">{newArrivalBanner.eyebrow}</p>
              <h2 className="mt-1 text-2xl font-extrabold text-white">{newArrivalBanner.title}</h2>
              <p className="mt-1 text-sm text-indigo-100">{newArrivalBanner.subtitle}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-marigold-300">
                {newArrivalBanner.ctaLabel} <ChevronRight size={16} />
              </span>
            </div>
          </Link>
        )}
        <div className="min-w-0">
          <ProductRail title="New arrivals" subtitle="Fresh drops across fashion, tech and home" href="/new-arrivals" products={newArrivals} wishlistIds={wishlistIds} signedIn={signedIn} />
        </div>
      </section>

      {coupons.length > 0 && (
        <section>
          <SectionHeader title="Coupons for you" subtitle="Apply at checkout — discounts are calculated automatically" href="/offers" linkLabel="All offers" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {coupons.map((c) => (
              <CouponCard key={c.code} coupon={couponCardData(c)} />
            ))}
          </div>
        </section>
      )}

      {byCategory.map(({ category, products }) => (
        <ProductRail
          key={category.slug}
          title={railCopy[category.slug]?.title ?? category.name}
          subtitle={railCopy[category.slug]?.subtitle}
          href={`/category/${category.slug}`}
          products={products}
          wishlistIds={wishlistIds}
          signedIn={signedIn}
        />
      ))}

      <ProductRail title="Top rated" subtitle="Highest-rated products in stock" href="/search?sort=rating" products={topRated} wishlistIds={wishlistIds} signedIn={signedIn} />

      <section>
        <SectionHeader title="Shop by brand" subtitle={`${brands.length} brands across every department`} />
        <div className="flex flex-wrap gap-2">
          {brands.map((b) => (
            <Link key={b.slug} href={`/search?brand=${b.slug}`} className="chip">
              {b.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
