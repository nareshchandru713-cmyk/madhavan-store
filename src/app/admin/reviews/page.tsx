import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { listReviewsAdmin } from "@/lib/data/reviews";
import { formatDate } from "@/lib/format";
import { deleteReviewAction, setReviewStatusAction } from "@/app/admin/actions";
import { AdminPageHeader, DemoTag, Table, td, th } from "@/components/admin/ui";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";

export const metadata: Metadata = { title: "Reviews" };

type SP = { q?: string; kind?: "all" | "demo" | "customer"; status?: "all" | "published" | "hidden"; page?: string };

export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const result = await listReviewsAdmin({ q: sp.q, kind: sp.kind ?? "all", status: sp.status ?? "all", page: Number(sp.page) || 1 });
  const pageHref = (p: number) => `/admin/reviews?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(p) })}`;
  return (
    <div>
      <AdminPageHeader
        title="Reviews"
        description={`${result.total} reviews. Demo reviews were generated for the demo store and are always labelled; customer reviews come from signed-in shoppers.`}
      />
      <Form action="/admin/reviews" className="card mb-4 grid gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Search product, title, text or name" className="input" aria-label="Search reviews" />
        <select name="kind" defaultValue={sp.kind ?? "all"} className="input" aria-label="Review type">
          <option value="all">Customer + demo</option>
          <option value="customer">Customer reviews</option>
          <option value="demo">Demo reviews</option>
        </select>
        <select name="status" defaultValue={sp.status ?? "all"} className="input" aria-label="Status">
          <option value="all">Any status</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
        </select>
        <button type="submit" className="btn-outline">
          Filter
        </button>
      </Form>
      <Table>
        <thead>
          <tr>
            <th className={th}>Review</th>
            <th className={th}>Product</th>
            <th className={th}>By</th>
            <th className={th}>Status</th>
            <th className={`${th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {result.reviews.map((r) => (
            <tr key={r.id} className="align-top hover:bg-slate-50">
              <td className={`${td} max-w-md`}>
                <p className="font-semibold text-slate-900">
                  <span className="mr-1.5 text-amber-500">{"★".repeat(r.rating)}</span>
                  {r.title}
                </p>
                <p className="line-clamp-2 text-xs text-slate-600">{r.body}</p>
              </td>
              <td className={td}>
                <Link href={`/product/${r.productSlug}#reviews`} className="line-clamp-2 text-xs font-medium text-brand-700 hover:underline" target="_blank">
                  {r.productName}
                </Link>
              </td>
              <td className={`${td} whitespace-nowrap text-xs text-slate-600`}>
                {r.displayName} {r.isDemo ? <DemoTag /> : r.isVerifiedPurchase ? <span className="badge bg-emerald-50 text-emerald-700">Verified</span> : null}
                <p className="text-slate-400">{formatDate(r.createdAt)}</p>
              </td>
              <td className={td}>
                <span className={`badge ${r.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{r.status}</span>
              </td>
              <td className={`${td} text-right`}>
                <div className="flex justify-end gap-1">
                  <form action={setReviewStatusAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value={r.status === "published" ? "hidden" : "published"} />
                    <button type="submit" className="btn-ghost px-2.5 py-1.5 text-xs">
                      {r.status === "published" ? "Hide" : "Publish"}
                    </button>
                  </form>
                  <form action={deleteReviewAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmSubmit message="Delete this review permanently?" className="btn-ghost px-2.5 py-1.5 text-xs text-rose-600">
                      Delete
                    </ConfirmSubmit>
                  </form>
                </div>
              </td>
            </tr>
          ))}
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
