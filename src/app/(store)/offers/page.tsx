import type { Metadata } from "next";
import { getBanners } from "@/lib/data/catalog";
import { listAvailableCoupons } from "@/lib/data/coupons";
import { couponCardData } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { SHIPPING_RULES } from "@/lib/pricing";
import { CouponCard } from "@/components/store/CouponCard";
import { PromoBanner } from "@/components/store/PromoBanner";
import { Breadcrumbs } from "@/components/store/listing/ProductListing";

export const metadata: Metadata = { title: "Coupons & offers" };

export default async function OffersPage() {
  const [coupons, campaigns] = await Promise.all([listAvailableCoupons(), getBanners("campaign")]);
  const storewide = coupons.filter((c) => !c.categoryId);
  const category = coupons.filter((c) => c.categoryId);
  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Coupons & offers" }]} />
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Coupons &amp; offers</h1>
      <p className="mt-1 text-sm text-slate-500">
        Apply one coupon per order in your cart. Discounts are calculated on the selling price of eligible items. Free delivery on orders above{" "}
        {formatINR(SHIPPING_RULES.freeShippingThreshold)}.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {campaigns.map((b) => (
          <PromoBanner key={b.id} banner={b} />
        ))}
      </div>
      <h2 className="section-title mt-10">Storewide coupons</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {storewide.map((c) => (
          <CouponCard key={c.code} coupon={couponCardData(c)} />
        ))}
      </div>
      <h2 className="section-title mt-10">Category coupons</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {category.map((c) => (
          <CouponCard key={c.code} coupon={couponCardData(c)} />
        ))}
      </div>
    </div>
  );
}
