import type { Metadata } from "next";
import Link from "next/link";
import { listInventoryMovements, listProductsAdmin, stockTargets } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { AdminPageHeader, DemoTag, Table, td, th } from "@/components/admin/ui";
import { AdjustStockForm } from "@/components/admin/AdminForms";

export const metadata: Metadata = { title: "Inventory" };

const REASON: Record<string, string> = {
  initial_stock: "Opening stock",
  restock: "Restock",
  sale: "Sale",
  cancellation: "Cancellation",
  adjustment: "Adjustment",
  return: "Return",
};

export default async function InventoryPage() {
  const [movements, lowResult, outResult, stockList] = await Promise.all([
    listInventoryMovements(80),
    listProductsAdmin({ stock: "low" }),
    listProductsAdmin({ stock: "out" }),
    stockTargets(),
  ]);
  const low = lowResult.items;
  const out = outResult.items;
  const targets = stockList.map((t) => ({ value: `${t.productId}:${t.variantId ?? ""}`, label: t.label, stock: t.stock }));
  return (
    <div>
      <AdminPageHeader title="Inventory" description="Record restocks and adjustments; every change is logged with a running balance." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">Stock movements</h2>
          <Table>
            <thead>
              <tr>
                <th className={th}>When</th>
                <th className={th}>Item</th>
                <th className={th}>Reason</th>
                <th className={`${th} text-right`}>Change</th>
                <th className={`${th} text-right`}>Balance</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={Number(m.id)}>
                  <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>{formatDateTime(String(m.created_at))}</td>
                  <td className={td}>
                    <span className="line-clamp-1 font-medium text-slate-800">
                      {m.product_name ?? "Deleted product"}
                      {m.variant_name ? ` — ${m.variant_name}` : ""}
                    </span>
                    <span className="text-xs text-slate-500">
                      {m.reference ? `${String(m.reference)} · ` : ""}
                      {String(m.note ?? "")}
                    </span>
                  </td>
                  <td className={td}>
                    <span className="text-slate-700">{REASON[String(m.reason)] ?? String(m.reason)}</span> {Number(m.is_demo) ? <DemoTag /> : null}
                  </td>
                  <td className={`${td} text-right font-semibold tabular-nums ${Number(m.change) < 0 ? "text-rose-600" : "text-emerald-700"}`}>
                    {Number(m.change) > 0 ? "+" : ""}
                    {Number(m.change)}
                  </td>
                  <td className={`${td} text-right tabular-nums text-slate-600`}>{m.balance_after == null ? "—" : Number(m.balance_after)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-extrabold text-slate-900">Record a stock movement</h2>
            <AdjustStockForm targets={targets} />
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-extrabold text-slate-900">Needs attention</h2>
            <ul className="space-y-2 text-sm">
              {[...out, ...low].map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <Link href={`/admin/products/${p.id}`} className="line-clamp-1 text-slate-700 hover:text-brand-700">
                    {p.name}
                  </Link>
                  <span className={`badge shrink-0 ${p.stock === 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"}`}>{p.stock === 0 ? "Out" : `${p.stock} left`}</span>
                </li>
              ))}
              {out.length + low.length === 0 && <li className="text-slate-500">Everything is well stocked.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
