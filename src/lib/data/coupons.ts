import { db, type Queryable } from "@/lib/server-db";
import type { CouponRule } from "@/lib/pricing";

type Row = Record<string, unknown>;

export type CouponRecord = CouponRule & {
  id: number;
  description: string;
  isDemo: boolean;
  categorySlug: string | null;
  createdAt: string;
};

const SELECT = `
  SELECT cp.*, c.name AS category_name, c.slug AS category_slug
    FROM coupons cp LEFT JOIN categories c ON c.id = cp.category_id`;

export function mapCoupon(r: Row): CouponRecord {
  return {
    id: Number(r.id),
    code: String(r.code).toUpperCase(),
    title: String(r.title),
    description: String(r.description ?? ""),
    discountType: r.discount_type as "percent" | "flat",
    discountValue: Number(r.discount_value),
    minOrderValue: Number(r.min_order_value),
    maxDiscount: r.max_discount == null ? null : Number(r.max_discount),
    categoryId: r.category_id == null ? null : Number(r.category_id),
    categoryName: (r.category_name as string | null) ?? null,
    categorySlug: (r.category_slug as string | null) ?? null,
    firstOrderOnly: Boolean(r.first_order_only),
    startsAt: (r.starts_at as string | null) ?? null,
    endsAt: (r.ends_at as string | null) ?? null,
    usageLimit: r.usage_limit == null ? null : Number(r.usage_limit),
    usedCount: Number(r.used_count),
    isActive: Boolean(r.is_active),
    isDemo: Boolean(r.is_demo),
    createdAt: String(r.created_at),
  };
}

export async function getCoupon(code: string, q: Queryable = db()): Promise<CouponRecord | null> {
  const row = await q.get<Row>(`${SELECT} WHERE cp.code = ? COLLATE NOCASE`, [code.trim()]);
  return row ? mapCoupon(row) : null;
}

export async function getCouponById(id: number): Promise<CouponRecord | null> {
  const row = await db().get<Row>(`${SELECT} WHERE cp.id = ?`, [id]);
  return row ? mapCoupon(row) : null;
}

/** Coupons a shopper can use right now (shown on the offers page and in the cart). */
export async function listAvailableCoupons(): Promise<CouponRecord[]> {
  const now = new Date().toISOString();
  const rows = await db().all<Row>(
    `${SELECT}
      WHERE cp.is_active = 1
        AND (cp.starts_at IS NULL OR cp.starts_at <= @now)
        AND (cp.ends_at IS NULL OR cp.ends_at >= @now)
        AND (cp.usage_limit IS NULL OR cp.used_count < cp.usage_limit)
      ORDER BY cp.category_id IS NOT NULL, cp.min_order_value`,
    { now },
  );
  return rows.map(mapCoupon);
}

export async function listAllCoupons(): Promise<CouponRecord[]> {
  return (await db().all<Row>(`${SELECT} ORDER BY cp.is_active DESC, cp.created_at DESC`)).map(mapCoupon);
}

export function couponStatus(c: CouponRecord, now = new Date()): "active" | "scheduled" | "expired" | "disabled" | "exhausted" {
  if (!c.isActive) return "disabled";
  if (c.endsAt && new Date(c.endsAt) < now) return "expired";
  if (c.startsAt && new Date(c.startsAt) > now) return "scheduled";
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return "exhausted";
  return "active";
}

export function describeCoupon(c: Pick<CouponRecord, "discountType" | "discountValue" | "maxDiscount">, fmt: (paise: number) => string): string {
  if (c.discountType === "flat") return `${fmt(c.discountValue)} off`;
  return c.maxDiscount != null ? `${c.discountValue}% off (up to ${fmt(c.maxDiscount)})` : `${c.discountValue}% off`;
}
