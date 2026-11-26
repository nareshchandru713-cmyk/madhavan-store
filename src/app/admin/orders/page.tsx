import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { listOrdersAdmin, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/data/orders";
import { formatDateTime } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { AdminPageHeader, DemoTag, Table, td, th } from "@/components/admin/ui";
import { StatusBadge } from "@/components/store/orders/OrderDetail";

export const metadata: Metadata = { title: "Orders" };

type SP = { q?: string; status?: string; kind?: "all" | "demo" | "real"; page?: string };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const result = await listOrdersAdmin({ q: sp.q, status: sp.status, kind: sp.kind ?? "all", page: Number(sp.page) || 1 });
  const pageHref = (p: number) => `/admin/orders?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(p) })}`;
  return (
    <div>
      <AdminPageHeader title="Orders" description={`${result.total} orders · demo orders are sample data; other orders were placed through the test-mode checkout`} />
      <Form action="/admin/orders" className="card mb-4 grid gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Order number, customer name or email" className="input" aria-label="Search orders" />
        <select name="status" defaultValue={sp.status ?? "all"} className="input" aria-label="Status">
          <option value="all">All statuses</option>
          {Object.entries(STATUS_LABEL)
            .filter(([k]) => k !== "placed")
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
        <select name="kind" defaultValue={sp.kind ?? "all"} className="input" aria-label="Order type">
          <option value="all">Real + demo</option>
          <option value="real">Test-mode / real only</option>
          <option value="demo">Demo only</option>
        </select>
        <button type="submit" className="btn-outline">
          Filter
        </button>
      </Form>
      <Table>
        <thead>
          <tr>
            <th className={th}>Order</th>
            <th className={th}>Customer</th>
            <th className={th}>Items</th>
            <th className={th}>Status</th>
            <th className={th}>Payment</th>
            <th className={`${th} text-right`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {result.orders.map((o) => (
            <tr key={o.id} className="hover:bg-slate-50">
              <td className={td}>
                <Link href={`/admin/orders/${o.id}`} className="whitespace-nowrap font-mono text-xs font-bold text-brand-700 hover:underline">
                  {o.orderNumber}
                </Link>
                <p className="text-xs text-slate-500">{formatDateTime(o.placedAt)}</p>
              </td>
              <td className={td}>
                <span className="font-medium text-slate-800">{o.customerName}</span> {o.isDemo && <DemoTag />}
                <p className="text-xs text-slate-500">{o.customerEmail}</p>
              </td>
              <td className={`${td} text-slate-600`}>{o.itemCount}</td>
              <td className={td}>
                <StatusBadge status={o.status} />
              </td>
              <td className={`${td} text-xs text-slate-600`}>{PAYMENT_LABEL[o.paymentStatus]}</td>
              <td className={`${td} text-right font-semibold tabular-nums`}>{formatINR(o.total)}</td>
            </tr>
          ))}
          {result.orders.length === 0 && (
            <tr>
              <td colSpan={6} className={`${td} py-10 text-center text-slate-500`}>
                No orders match these filters.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      {result.pageCount > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          {result.page > 1 && (
            <Link href={pageHref(result.page - 1)} className="btn-outline py-1.5">
              Previous
            </Link>
          )}
          {result.page < result.pageCount && (
            <Link href={pageHref(result.page + 1)} className="btn-outline py-1.5">
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
