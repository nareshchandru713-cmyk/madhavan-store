import { Truck } from "lucide-react";
import { formatINR } from "@/lib/money";
import { SHIPPING_RULES, type Totals } from "@/lib/pricing";

export function OrderSummary({ totals, couponCode, title = "Price details", children }: { totals: Totals; couponCode?: string | null; title?: string; children?: React.ReactNode }) {
  const row = "flex items-center justify-between gap-4 py-1.5";
  return (
    <section className="card p-5" aria-label={title}>
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">{title}</h2>
      <dl className="mt-3 text-sm" data-testid="order-summary">
        <div className={row}>
          <dt className="text-slate-600">
            Price ({totals.itemCount} item{totals.itemCount === 1 ? "" : "s"})
          </dt>
          <dd className="tabular-nums text-slate-900" data-testid="mrp-total">
            {formatINR(totals.mrpTotal)}
          </dd>
        </div>
        {totals.productDiscount > 0 && (
          <div className={row}>
            <dt className="text-slate-600">Discount on MRP</dt>
            <dd className="tabular-nums font-medium text-emerald-700" data-testid="product-discount">
              −{formatINR(totals.productDiscount)}
            </dd>
          </div>
        )}
        {totals.couponDiscount > 0 && (
          <div className={row}>
            <dt className="text-slate-600">Coupon {couponCode ? <code className="font-semibold">({couponCode})</code> : null}</dt>
            <dd className="tabular-nums font-medium text-emerald-700" data-testid="coupon-discount">
              −{formatINR(totals.couponDiscount)}
            </dd>
          </div>
        )}
        <div className={row}>
          <dt className="text-slate-600">Delivery charges</dt>
          <dd className="tabular-nums" data-testid="shipping-fee">
            {totals.itemCount === 0 ? "—" : totals.shippingFee === 0 ? <span className="font-medium text-emerald-700">Free</span> : formatINR(totals.shippingFee)}
          </dd>
        </div>
        <div className="mt-2 flex items-center justify-between gap-4 border-t border-dashed border-slate-200 pt-3 text-base font-extrabold text-slate-900">
          <dt>Total amount</dt>
          <dd className="tabular-nums" data-testid="order-total">
            {formatINR(totals.total)}
          </dd>
        </div>
      </dl>
      {totals.totalSavings > 0 && (
        <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">You save {formatINR(totals.totalSavings)} on this order</p>
      )}
      {totals.amountToFreeShipping > 0 && (
        <div className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-xs text-brand-900">
          <p className="flex items-center gap-1.5 font-semibold">
            <Truck size={14} /> Add {formatINR(totals.amountToFreeShipping)} more for free delivery
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-100">
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${Math.min(100, Math.round(((SHIPPING_RULES.freeShippingThreshold - totals.amountToFreeShipping) / SHIPPING_RULES.freeShippingThreshold) * 100))}%` }}
            />
          </div>
        </div>
      )}
      {children}
    </section>
  );
}
