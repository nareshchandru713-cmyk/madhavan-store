import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { findCartId, priceCart } from "@/lib/data/cart";
import { listAddresses } from "@/lib/data/account";
import { formatINR } from "@/lib/money";
import { CheckoutForm } from "@/components/store/checkout/CheckoutForm";
import { OrderSummary } from "@/components/store/cart/OrderSummary";
import { ProductImage } from "@/components/ui/ProductImage";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const cart = await priceCart(await findCartId(), user.id);
  if (!cart.lines.length) redirect("/cart");
  if (!cart.canCheckout) redirect("/cart");
  const addresses = await listAddresses(user.id);

  return (
    <div className="container-page py-6">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Checkout</h1>
        <Link href="/cart" className="text-sm font-semibold text-brand-700 hover:underline">
          ← Back to cart
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <CheckoutForm addresses={addresses} total={cart.totals.total} defaultName={user.name} defaultPhone={user.phone} />
        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <section className="card p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">Order items</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {cart.lines.map((l) => (
                <li key={l.itemId} className="flex items-center gap-3 py-2.5">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <ProductImage src={l.image} alt="" categorySlug={l.categorySlug} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="line-clamp-1 font-medium text-slate-800">{l.name}</span>
                    <span className="text-xs text-slate-500">
                      {l.variantName ? `${l.variantName} · ` : ""}Qty {l.quantity} × {formatINR(l.unitPrice)}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-slate-900">{formatINR(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </section>
          <OrderSummary totals={cart.totals} couponCode={cart.coupon?.ok ? cart.coupon.code : null} title="Payment summary">
            {cart.coupon && !cart.coupon.ok && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
                Coupon {cart.coupon.code} isn&apos;t applied: {cart.coupon.reason}{" "}
                <Link href="/cart" className="font-semibold underline">
                  Update in cart
                </Link>
              </p>
            )}
          </OrderSummary>
        </aside>
      </div>
    </div>
  );
}
