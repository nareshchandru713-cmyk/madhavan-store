import Link from "next/link";
import { Plus } from "lucide-react";
import { dashboardStats } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { STATUS_LABEL, type OrderStatus } from "@/lib/data/orders";
import { AdminPageHeader, DemoTag, StatCard, Table, td, th } from "@/components/admin/ui";
import { StatusBadge } from "@/components/store/orders/OrderDetail";
import { ProductImage } from "@/components/ui/ProductImage";

export default async function AdminDashboard() {
  const s = await dashboardStats();
  const maxSales = Math.max(1, ...s.byCategory.map((c) => c.sales));
  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="Store overview — catalogue, orders, stock and customers."
        actions={
          <>
            <Link href="/admin/products/new" className="btn-primary">
              <Plus size={16} /> Add product
            </Link>
            <Link href="/admin/orders" className="btn-outline">
              View orders
            </Link>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={s.products.total} hint={`${s.products.active} active · ${s.products.featured} featured`} href="/admin/products" />
        <StatCard label="Low / out of stock" value={`${s.products.low} / ${s.products.out}`} tone={s.products.low + s.products.out > 0 ? "warn" : "good"} hint="Needs restocking" href="/admin/inventory" />
        <StatCard
          label="Orders"
          value={s.orders.total}
          hint={`${s.orders.real} real/test-mode · ${s.orders.demo} demo · ${s.orders.open} open${s.orders.pending ? ` · ${s.orders.pending} awaiting payment` : ""}`}
          href="/admin/orders"
        />
        <StatCard label="Revenue (test mode)" value={formatINR(s.revenue.real)} tone="good" hint={`Excludes ${formatINR(s.revenue.demo)} of demo orders`} />
        <StatCard label="Customers" value={s.customers.total} hint={`${s.customers.demo} demo accounts`} href="/admin/customers" />
        <StatCard label="Reviews" value={s.reviews.total} hint={`${s.reviews.total - s.reviews.demo} from customers · ${s.reviews.demo} demo`} href="/admin/reviews" />
        <StatCard label="Categories" value={s.byCategory.length} hint={s.byCategory.map((c) => `${c.name} ${c.products}`).join(" · ")} />
        <StatCard label="Units in stock" value={s.byCategory.reduce((a, c) => a + c.units, 0).toLocaleString("en-IN")} hint="Across all products and options" href="/admin/inventory" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">Recent orders</h2>
          <Table>
            <thead>
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Customer</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {s.recentOrders.map((o) => (
                <tr key={o.order_number} className="hover:bg-slate-50">
                  <td className={td}>
                    <Link href={`/admin/orders?q=${o.order_number}`} className="whitespace-nowrap font-mono text-xs font-semibold text-brand-700 hover:underline">
                      {o.order_number}
                    </Link>
                    <p className="text-xs text-slate-500">{formatDate(o.placed_at)}</p>
                  </td>
                  <td className={td}>
                    {o.customer_name} {o.is_demo ? <DemoTag /> : null}
                  </td>
                  <td className={td}>
                    <StatusBadge status={o.status as OrderStatus} />
                  </td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{formatINR(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">Sales by category</h2>
          <div className="card space-y-4 p-5">
            {s.byCategory.map((c) => (
              <div key={c.slug}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-slate-800">{c.name}</span>
                  <span className="tabular-nums text-slate-600">{formatINR(c.sales)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.round((c.sales / maxSales) * 100)}%` }} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {c.products} products · {c.units.toLocaleString("en-IN")} units in stock
                </p>
              </div>
            ))}
            <p className="text-xs text-slate-400">Includes demo and test-mode orders (excluding cancelled).</p>
          </div>
        </section>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">Low &amp; out of stock</h2>
          <div className="card divide-y divide-slate-100">
            {s.lowStock.length === 0 && <p className="p-5 text-sm text-slate-500">All products are well stocked.</p>}
            {s.lowStock.map((p) => (
              <Link key={p.id} href={`/admin/products/${p.id}`} className="flex items-center gap-3 p-3 hover:bg-slate-50">
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  <ProductImage src={p.image} alt="" categorySlug={p.categorySlug} />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate font-medium text-slate-800">{p.name}</span>
                  <span className="text-xs text-slate-500">{p.sku}</span>
                </span>
                <span className={`badge ${p.stock === 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"}`}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">Top sellers</h2>
          <div className="card divide-y divide-slate-100">
            {s.topSellers.map((t, i) => (
              <div key={`${t.product_id}-${i}`} className="flex items-center gap-3 p-3 text-sm">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-800">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{t.product_name}</span>
                <span className="text-slate-500">{t.qty} sold</span>
                <span className="w-24 text-right font-semibold tabular-nums">{formatINR(t.revenue)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">Order statuses: {Object.values(STATUS_LABEL).slice(1).join(" → ")}</p>
        </section>
      </div>
    </div>
  );
}
