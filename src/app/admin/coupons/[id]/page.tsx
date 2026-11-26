import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories } from "@/lib/data/catalog";
import { getCouponById } from "@/lib/data/coupons";
import { paiseToInput } from "@/lib/money";
import { AdminPageHeader } from "@/components/admin/ui";
import { CouponForm, type CouponFormValues } from "@/components/admin/AdminForms";

export const metadata: Metadata = { title: "Coupon" };

const toDateInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  return d.toISOString().slice(0, 10);
};

export default async function CouponPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: c.name }));
  let initial: CouponFormValues;
  if (id === "new") {
    initial = { code: "", title: "", description: "", discountType: "percent", discountValue: "", minOrderValue: "0", maxDiscount: "", categoryId: "", firstOrderOnly: false, startsAt: "", endsAt: "", usageLimit: "", isActive: true };
  } else {
    const c = await getCouponById(Number(id));
    if (!c) notFound();
    initial = {
      id: c.id,
      code: c.code,
      title: c.title,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountType === "flat" ? paiseToInput(c.discountValue) : String(c.discountValue),
      minOrderValue: paiseToInput(c.minOrderValue),
      maxDiscount: c.maxDiscount != null ? paiseToInput(c.maxDiscount) : "",
      categoryId: c.categoryId ? String(c.categoryId) : "",
      firstOrderOnly: c.firstOrderOnly,
      startsAt: toDateInput(c.startsAt),
      endsAt: toDateInput(c.endsAt),
      usageLimit: c.usageLimit ? String(c.usageLimit) : "",
      isActive: c.isActive,
    };
  }
  return (
    <div className="max-w-3xl">
      <AdminPageHeader
        title={initial.id ? `Edit ${initial.code}` : "New coupon"}
        actions={
          <Link href="/admin/coupons" className="btn-outline">
            Back to coupons
          </Link>
        }
      />
      <CouponForm initial={initial} categories={categories} />
    </div>
  );
}
