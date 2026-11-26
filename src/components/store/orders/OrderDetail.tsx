import Link from "next/link";
import { Check, FlaskConical } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { computeTotals } from "@/lib/pricing";
import { PAYMENT_LABEL, PAYMENT_METHOD_LABEL, STATUS_LABEL, type Order, type OrderStatus } from "@/lib/data/orders";
import { OrderSummary } from "@/components/store/cart/OrderSummary";
import { ProductImage } from "@/components/ui/ProductImage";

const FLOW: OrderStatus[] = ["confirmed", "processing", "shipped", "delivered"];

export const STATUS_STYLE: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  processing: "bg-indigo-100 text-indigo-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-200 text-slate-700",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "cancelled" || order.status === "pending_payment") {
    return (
      <ol className="space-y-3">
        {order.history.map((h, i) => (
          <li key={i} className="flex gap-3 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-400" />
            <span>
              <span className="font-semibold text-slate-800">{STATUS_LABEL[h.status as OrderStatus] ?? h.status}</span>
              <span className="block text-slate-600">{h.note}</span>
              <span className="block text-xs text-slate-400">{formatDateTime(h.createdAt)}</span>
            </span>
          </li>
        ))}
      </ol>
    );
  }
  const reached = FLOW.indexOf(order.status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {FLOW.map((s, i) => {
        const done = i <= reached;
        const event = [...order.history].reverse().find((h) => h.status === s);
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            {i > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full ${i <= reached ? "bg-emerald-500" : "bg-slate-200"}`} />}
            <span className={`relative z-10 grid h-7 w-7 place-items-center rounded-full ${done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-400"}`}>
              <Check size={15} />
            </span>
            <span className={`mt-2 text-xs font-semibold ${done ? "text-slate-900" : "text-slate-400"}`}>{STATUS_LABEL[s]}</span>
            {event && <span className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">{formatDateTime(event.createdAt)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderDetail({ order, actions }: { order: Order; actions?: React.ReactNode }) {
  const totals = {
    ...computeTotals([]),
    itemCount: order.itemCount,
    mrpTotal: order.mrpTotal,
    itemsSubtotal: order.itemsSubtotal,
    productDiscount: order.productDiscount,
    couponDiscount: order.couponDiscount,
    shippingFee: order.shippingFee,
    total: order.total,
    totalSavings: order.productDiscount + order.couponDiscount,
    amountToFreeShipping: 0,
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        {order.isDemo && (
          <p className="flex gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
            <FlaskConical size={18} className="shrink-0" />
            This is a demonstration order created by the seed script. No payment was taken and nothing was shipped.
          </p>
        )}
        <section className="card p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-extrabold text-slate-900">Order status</h2>
            <StatusBadge status={order.status} />
          </div>
          <OrderTimeline order={order} />
        </section>
        <section className="card p-5">
          <h2 className="font-extrabold text-slate-900">Items</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-4 py-4">
                <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <ProductImage src={item.imageUrl} alt={item.productName} />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  {item.productSlug ? (
                    <Link href={`/product/${item.productSlug}`} className="font-semibold text-slate-900 hover:text-brand-700">
                      {item.productName}
                    </Link>
                  ) : (
                    <span className="font-semibold text-slate-900">{item.productName}</span>
                  )}
                  <p className="text-xs text-slate-500">
                    {item.variantName ? `${item.variantName} · ` : ""}SKU {item.sku}
                  </p>
                  <p className="mt-1 text-slate-600">
                    {item.quantity} × {formatINR(item.unitPrice)}
                    {item.unitMrp > item.unitPrice && <span className="ml-2 text-xs text-slate-400 line-through">{formatINR(item.unitMrp)}</span>}
                  </p>
                </div>
                <span className="font-bold tabular-nums text-slate-900">{formatINR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </section>
        {actions}
      </div>
      <aside className="space-y-4">
        <OrderSummary totals={totals} couponCode={order.couponCode} title="Payment summary" />
        <section className="card space-y-3 p-5 text-sm">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Payment</h3>
            <p className="mt-1 font-medium text-slate-900">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</p>
            <p className="text-slate-600">{PAYMENT_LABEL[order.paymentStatus]}</p>
            {order.paymentReference && <p className="text-xs text-slate-500">Reference: {order.paymentReference}</p>}
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Delivery address</h3>
            <p className="mt-1 font-medium text-slate-900">{order.shipping.name}</p>
            <p className="text-slate-600">
              {[order.shipping.line1, order.shipping.line2, order.shipping.landmark].filter(Boolean).join(", ")}
              <br />
              {order.shipping.city}, {order.shipping.state} – {order.shipping.pincode}
            </p>
            <p className="text-slate-500">Phone: {order.shipping.phone}</p>
          </div>
          <p className="text-xs text-slate-500">Placed {formatDateTime(order.placedAt)}</p>
        </section>
      </aside>
    </div>
  );
}
