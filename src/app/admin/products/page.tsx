import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Eye, Pencil, Plus } from "lucide-react";
import { getCategories } from "@/lib/data/catalog";
import { listProductsAdmin } from "@/lib/data/admin";
import { formatINR } from "@/lib/money";
import { toggleProductActiveAction } from "@/app/admin/actions";
import { AdminPageHeader, Flash, Table, td, th } from "@/components/admin/ui";
import { ProductImage } from "@/components/ui/ProductImage";

export const metadata: Metadata = { title: "Products" };

type SP = { q?: string; category?: string; status?: "all" | "active" | "inactive"; stock?: "all" | "low" | "out"; page?: string; deleted?: string };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [categories, result] = await Promise.all([
    getCategories(),
    listProductsAdmin({ q: sp.q, category: sp.category || undefined, status: sp.status, stock: sp.stock, page: Number(sp.page) || 1 }),
  ]);
  const pageHref = (p: number) => {
    const params = new URLSearchParams(Object.entries({ ...sp, page: String(p), deleted: undefined }).filter(([, v]) => v) as Array<[string, string]>);
    return `/admin/products?${params}`;
  };

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${result.total} products · edit details, prices, stock, options and images`}
        actions={
          <Link href="/admin/products/new" className="btn-primary">
            <Plus size={16} /> Add product
          </Link>
        }
      />
      {sp.deleted && <Flash>Product removed from the catalogue.</Flash>}
      <Form action="/admin/products" className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Search name, SKU or brand" className="input" aria-label="Search products" />
        <select name="category" defaultValue={sp.category ?? ""} className="input" aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? "all"} className="input" aria-label="Status">
          <option value="all">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Hidden</option>
        </select>
        <select name="stock" defaultValue={sp.stock ?? "all"} className="input" aria-label="Stock">
          <option value="all">Any stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
        <button type="submit" className="btn-outline">
          Filter
        </button>
      </Form>
      <Table>
        <thead>
          <tr>
            <th className={th}>Product</th>
            <th className={th}>Category</th>
            <th className={`${th} text-right`}>Price</th>
            <th className={`${th} text-right`}>Stock</th>
            <th className={th}>Status</th>
            <th className={`${th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {result.items.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className={td}>
                <div className="flex items-center gap-3">
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <ProductImage src={p.image} alt="" categorySlug={p.categorySlug} />
                  </span>
                  <div className="min-w-0">
                    <Link href={`/admin/products/${p.id}`} className="line-clamp-1 font-semibold text-slate-900 hover:text-brand-700">
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {p.sku} · {p.brandName}
                      {p.hasVariants ? ` · ${p.variantLabel} options` : ""}
                    </p>
                  </div>
                </div>
              </td>
              <td className={`${td} text-slate-600`}>
                {p.categoryName}
                <p className="text-xs text-slate-400">{p.subcategoryName}</p>
              </td>
              <td className={`${td} text-right tabular-nums`}>
                <span className="font-semibold">{formatINR(p.sellingPrice)}</span>
                {p.discountPercent > 0 && (
                  <p className="text-xs text-slate-500">
                    <span className="line-through">{formatINR(p.originalPrice)}</span> · {p.discountPercent}% off
                  </p>
                )}
              </td>
              <td className={`${td} text-right`}>
                <span className={`badge ${p.availability === "out_of_stock" ? "bg-rose-100 text-rose-700" : p.availability === "low_stock" ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
                  {p.stock}
                </span>
              </td>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  {p.isActive ? <span className="badge bg-emerald-50 text-emerald-700">Active</span> : <span className="badge bg-slate-200 text-slate-600">Hidden</span>}
                  {p.isFeatured && <span className="badge bg-brand-50 text-brand-800">Featured</span>}
                  {p.isNewArrival && <span className="badge bg-indigo-50 text-indigo-700">New</span>}
                </div>
              </td>
              <td className={`${td} text-right`}>
                <div className="flex items-center justify-end gap-1">
                  <Link href={`/admin/products/${p.id}`} className="btn-ghost px-2.5 py-1.5" aria-label={`Edit ${p.name}`}>
                    <Pencil size={15} />
                  </Link>
                  <Link href={`/product/${p.slug}`} className="btn-ghost px-2.5 py-1.5" aria-label={`View ${p.name} in store`} target="_blank">
                    <Eye size={15} />
                  </Link>
                  <form action={toggleProductActiveAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="active" value={p.isActive ? "0" : "1"} />
                    <button type="submit" className="btn-ghost px-2.5 py-1.5 text-xs">
                      {p.isActive ? "Hide" : "Publish"}
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
          {result.items.length === 0 && (
            <tr>
              <td className={`${td} py-10 text-center text-slate-500`} colSpan={6}>
                No products match these filters.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      {result.pageCount > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Page {result.page} of {result.pageCount}
          </span>
          <div className="flex gap-2">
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
        </div>
      )}
    </div>
  );
}
