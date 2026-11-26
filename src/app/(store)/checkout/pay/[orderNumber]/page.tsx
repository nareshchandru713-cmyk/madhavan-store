import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, FlaskConical, Lock, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getOrderByNumber } from "@/lib/data/orders";
import { formatINR } from "@/lib/money";
import { retryPaymentAction, testPaymentAction } from "@/app/actions/checkout";
import { CancelOrderButton } from "@/components/store/orders/CancelOrderButton";
import { LogoMark } from "@/components/store/Logo";

export const metadata: Metadata = { title: "Test payment" };

export default async function TestPaymentPage({ params, searchParams }: { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ failed?: string }> }) {
  const { orderNumber } = await params;
  const { failed } = await searchParams;
  const user = await requireUser(`/checkout/pay/${orderNumber}`);
  const order = await getOrderByNumber(orderNumber);
  if (!order || order.userId !== user.id) notFound();
  if (order.status !== "pending_payment") redirect(`/orders/${order.orderNumber}`);
  const declined = order.paymentStatus === "failed";

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-lg">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-pop">
          <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <LogoMark size={28} />
              <span className="font-bold">Madhavan Test Pay</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-900">
              <FlaskConical size={12} /> Test mode
            </span>
          </div>
          <div className="space-y-5 p-6">
            <div className="rounded-2xl bg-slate-50 p-4 text-center ring-1 ring-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Amount to pay</p>
              <p className="mt-1 text-4xl font-extrabold tabular-nums text-slate-900" data-testid="pay-amount">
                {formatINR(order.total)}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Order <span className="font-mono font-semibold text-slate-700">{order.orderNumber}</span> · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
              </p>
            </div>

            {(declined || failed) && (
              <div role="alert" className="flex gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
                <XCircle size={20} className="shrink-0" />
                <div>
                  <p className="font-bold">Test payment declined</p>
                  <p className="mt-0.5">Nothing was charged. Retry the payment, switch to a successful outcome, or cancel the order.</p>
                </div>
              </div>
            )}

            <p className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900 ring-1 ring-amber-200">
              This is a <strong>simulated payment page</strong> for the demo store. No card, UPI or bank details are collected and no real money moves. Choose an
              outcome to see how the store handles it.
            </p>

            {declined ? (
              <form action={retryPaymentAction}>
                <input type="hidden" name="orderNumber" value={order.orderNumber} />
                <button type="submit" className="btn-primary w-full py-3 text-base">
                  Retry payment
                </button>
              </form>
            ) : (
              <div className="grid gap-3">
                <form action={testPaymentAction}>
                  <input type="hidden" name="orderNumber" value={order.orderNumber} />
                  <input type="hidden" name="outcome" value="success" />
                  <button type="submit" className="btn w-full bg-emerald-600 py-3 text-base text-white hover:bg-emerald-700" data-testid="pay-success">
                    <CheckCircle2 size={18} /> Simulate successful payment
                  </button>
                </form>
                <form action={testPaymentAction}>
                  <input type="hidden" name="orderNumber" value={order.orderNumber} />
                  <input type="hidden" name="outcome" value="failure" />
                  <button type="submit" className="btn-outline w-full py-3 text-base" data-testid="pay-failure">
                    <XCircle size={18} /> Simulate declined payment
                  </button>
                </form>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <Lock size={13} /> Sandbox — no real transaction
              </span>
              <CancelOrderButton orderNumber={order.orderNumber} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
