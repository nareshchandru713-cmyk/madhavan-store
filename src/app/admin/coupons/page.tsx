import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { couponStatus, describeCoupon, listAllCoupons } from "@/lib/data/coupons";
import { formatDate } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { deleteCouponAction, toggleCouponAction } from "@/app/admin/actions";
import { AdminPageHeader, DemoTag, Flash, Table, td, th } from "@/components/admin/ui";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";

export const metadata: Metadata = { title: "Coupons" };

const STATUS_STYLE = {
  active: "bg-emerald-50 text-emerald-700",
  scheduled: "bg-sky-50 text-sky-700",
  expired: "bg-slate-200 text-slate-600",
  disabled: "bg-slate-200 text-slate-600",
  exhausted: "bg-amber-100 text-amber-800",
};

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const { saved, deleted } = await searchParams;
  const coupons = await listAllCoupons();
  return (
    <div>
      <AdminPageHeader
        title="Coupons"
        description="Discount codes are validated and calculated on the server at cart, checkout and order placement."
        actions={
          <Link href="/admin/coupons/new" className="btn-primary">
            <Plus size={16} /> New coupon
          </Link>
        }
      />
      {saved && <Flash>Coupon saved.</Flash>}
      {deleted && <Flash>Coupon deleted.</Flash>}
      <Table>
        <thead>
          <tr>
            <th className={th}>Code</th>
            <th className={th}>Offer</th>
            <th className={th}>Rules</th>
            <th className={th}>Validity</th>
            <th className={th}>Used</th>
            <th className={th}>Status</th>
            <th className={`${th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {coupons.map((c) => {
            const status = couponStatus(c);
            return (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className={td}>
                  <Link href={`/admin/coupons/${c.id}`} className="font-mono font-bold text-brand-700 hover:underline">
                    {c.code}
                  </Link>{" "}
                  {c.isDemo && <DemoTag />}
                </td>
                <td className={td}>
                  <p className="font-medium text-slate-800">{c.title}</p>
                  <p className="text-xs text-slate-500">{describeCoupon(c, formatINR)}</p>
                </td>
                <td className={`${td} text-xs text-slate-600`}>
                  {c.minOrderValue > 0 ? `Min ${formatINR(c.minOrderValue)}` : "No minimum"}
                  <br />
                  {c.categoryName ? `${c.categoryName} only` : "All categories"}
                  {c.firstOrderOnly ? " · first order" : ""}
                </td>
                <td className={`${td} whitespace-nowrap text-xs text-slate-600`}>
                  {c.startsAt ? formatDate(c.startsAt) : "Any time"} → {c.endsAt ? formatDate(c.endsAt) : "no expiry"}
                </td>
                <td className={`${td} tabular-nums text-slate-600`}>
                  {c.usedCount}
                  {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                </td>
                <td className={td}>
                  <span className={`badge ${STATUS_STYLE[status]}`}>{status}</span>
                </td>
                <td className={`${td} text-right`}>
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/coupons/${c.id}`} className="btn-ghost px-2.5 py-1.5 text-xs">
                      Edit
                    </Link>
                    <form action={toggleCouponAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="active" value={c.isActive ? "0" : "1"} />
                      <button type="submit" className="btn-ghost px-2.5 py-1.5 text-xs">
                        {c.isActive ? "Disable" : "Enable"}
                      </button>
                    </form>
                    <form action={deleteCouponAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <ConfirmSubmit message={`Delete coupon ${c.code}? Orders that used it keep their discount.`} className="btn-ghost px-2.5 py-1.5 text-xs text-rose-600">
                        Delete
                      </ConfirmSubmit>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}
