import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ShoppingBag } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getCart } from "@/lib/data/cart";
import { productRail } from "@/lib/data/catalog";
import { getWishlistIds } from "@/lib/data/account";
import { listAvailableCoupons } from "@/lib/data/coupons";
import { CartLineItem } from "@/components/store/cart/CartLineItem";
import { CouponBox } from "@/components/store/cart/CouponBox";
import { OrderSummary } from "@/components/store/cart/OrderSummary";
import { ProductRail } from "@/components/store/ProductRail";
import { isBrowseOnly } from "@/lib/browse-only";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const [user, cart] = await Promise.all([getCurrentUser(), getCart()]);
  const wishlistIds = await getWishlistIds(user?.id);

  if (!cart.lines.length) {
    return (
      <div className="container-page py-10">
        <div className="card mx-auto flex max-w-xl flex-col items-center px-6 py-14 text-center">
          <ShoppingBag size={44} className="text-brand-300" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Your cart is empty</h1>
          <p className="mt-2 text-sm text-slate-500">
            {isBrowseOnly()
              ? "This live preview is browse-only, so shopping is turned off. The catalogue, search and offers are all open to explore."
              : "Browse today's deals or pick up where you left off."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/deals" className="btn-primary">
              Shop today&apos;s deals
            </Link>
            {!user && !isBrowseOnly() && (
              <Link href="/login?next=/cart" className="btn-outline">
                Sign in to see your saved cart
              </Link>
            )}
          </div>
        </div>
        <div className="mt-12">
          <ProductRail title="Popular right now" href="/search" products={await productRail("featured", 10)} wishlistIds={wishlistIds} signedIn={Boolean(user)} />
        </div>
      </div>
    );
  }

  const coupons = (await listAvailableCoupons())
    .filter((c) => !(c.firstOrderOnly && !user))
    .slice(0, 4)
    .map((c) => ({ code: c.code, title: c.title }));

  return (
    <div className="container-page py-6">
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        Shopping cart <span className="text-base font-semibold text-slate-500">({cart.totals.itemCount} items)</span>
      </h1>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card px-5" aria-label="Cart items">
          {cart.isDemo && (
            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
              This cart was pre-filled with sample items for the demo account.
            </p>
          )}
          <ul className="divide-y divide-slate-100">
            {cart.lines.map((line) => (
              <CartLineItem key={line.itemId} line={line} />
            ))}
          </ul>
        </section>
        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <CouponBox applied={cart.couponCode} appliedOk={Boolean(cart.coupon?.ok)} reason={cart.coupon && !cart.coupon.ok ? cart.coupon.reason : undefined} suggestions={coupons} />
          <OrderSummary totals={cart.totals} couponCode={cart.coupon?.ok ? cart.coupon.code : null}>
            {cart.canCheckout ? (
              <Link href="/checkout" className="btn-accent mt-4 w-full py-3 text-base" data-testid="checkout-button">
                Proceed to checkout
              </Link>
            ) : (
              <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">Fix the highlighted items in your cart to continue to checkout.</p>
            )}
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck size={14} /> Safe, secure checkout · test-mode payments
            </p>
          </OrderSummary>
        </aside>
      </div>
    </div>
  );
}
