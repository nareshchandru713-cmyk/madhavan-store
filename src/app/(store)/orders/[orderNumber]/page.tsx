import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getOrderByNumber } from "@/lib/data/orders";
import { formatINR } from "@/lib/money";
import { OrderDetail } from "@/components/store/orders/OrderDetail";
import { CancelOrderButton } from "@/components/store/orders/CancelOrderButton";

export const metadata: Metadata = { title: "Order details" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ placed?: string; paid?: string }> }) {
  const { orderNumber } = await params;
  const { placed, paid } = await searchParams;
  const user = await requireUser(`/orders/${orderNumber}`);
  const order = await getOrderByNumber(orderNumber);
  if (!order || (order.userId !== user.id && user.role !== "admin")) notFound();
  const cancellable = ["pending_payment", "confirmed", "processing"].includes(order.status) && order.userId === user.id;

  return (
    <div className="container-page py-6">
      {placed && order.status !== "cancelled" && (
        <div className="mb-6 flex flex-col items-center rounded-3xl bg-emerald-50 px-6 py-8 text-center ring-1 ring-emerald-200" role="status">
          <CheckCircle2 size={44} className="text-emerald-600" />
          <h1 className="mt-3 text-2xl font-extrabold text-emerald-900">Thank you — your order is placed!</h1>
          <p className="mt-1 text-sm text-emerald-800">
            Order <span className="font-mono font-bold">{order.orderNumber}</span> · {formatINR(order.total)}
            {paid ? " · test-mode payment approved (no real money was charged)" : order.paymentMethod === "cod" ? " · pay on delivery" : ""}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-primary">
              Continue shopping
            </Link>
            <Link href="/account" className="btn-outline">
              View all orders
            </Link>
          </div>
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            <Link href="/account" className="hover:text-brand-700">
              My orders
            </Link>{" "}
            / {order.orderNumber}
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Order {order.orderNumber}</h2>
        </div>
        {order.status === "pending_payment" && order.userId === user.id && (
          <Link href={`/checkout/pay/${order.orderNumber}`} className="btn-accent">
            Complete test payment
          </Link>
        )}
      </div>
      <OrderDetail
        order={order}
        actions={
          cancellable ? (
            <section className="card flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="text-sm text-slate-600">Changed your mind? You can cancel until the order ships.</p>
              <CancelOrderButton orderNumber={order.orderNumber} />
            </section>
          ) : null
        }
      />
    </div>
  );
}
