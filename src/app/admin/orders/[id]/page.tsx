import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderById, NEXT_STATUSES, STATUS_LABEL } from "@/lib/data/orders";
import { AdminPageHeader } from "@/components/admin/ui";
import { OrderStatusForm } from "@/components/admin/AdminForms";
import { OrderDetail } from "@/components/store/orders/OrderDetail";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderById(Number(id));
  if (!order) notFound();
  const options = NEXT_STATUSES[order.status]
    .filter((s) => !(s === "confirmed" && order.paymentMethod === "test_online" && order.paymentStatus !== "test_paid"))
    .map((s) => ({ value: s, label: STATUS_LABEL[s] }));
  return (
    <div>
      <AdminPageHeader
        title={`Order ${order.orderNumber}`}
        description={`${order.customerName} · ${order.customerEmail}${order.customerPhone ? ` · ${order.customerPhone}` : ""}`}
        actions={
          <Link href="/admin/orders" className="btn-outline">
            All orders
          </Link>
        }
      />
      <OrderDetail
        order={order}
        actions={
          <section className="card p-5">
            <h2 className="mb-3 font-extrabold text-slate-900">Fulfilment</h2>
            <OrderStatusForm orderId={order.id} options={options} />
            {order.status === "pending_payment" && (
              <p className="mt-3 text-xs text-slate-500">This order is awaiting the customer&apos;s test-mode payment. It confirms automatically when the payment succeeds.</p>
            )}
          </section>
        }
      />
    </div>
  );
}
