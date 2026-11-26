/**
 * Single source of truth for price maths. The cart page, checkout page and the
 * order-placement transaction all call these functions, so the amount a shopper
 * sees is exactly the amount that is recorded on the order.
 *
 * All amounts are integer paise.
 */

import { formatINR } from "./money";

export const SHIPPING_RULES = {
  /** Orders whose value after discounts is at least this amount ship free. */
  freeShippingThreshold: 49_900,
  shippingFee: 4_900,
} as const;

export const MAX_QTY_PER_LINE = 10;

/** Whole-number discount, rounded down so savings are never overstated. Mirrors the SQL generated column. */
export function discountPercent(originalPrice: number, sellingPrice: number): number {
  if (originalPrice <= 0 || sellingPrice >= originalPrice) return 0;
  return Math.floor(((originalPrice - sellingPrice) * 100) / originalPrice);
}

export type PricingLine = {
  categoryId: number;
  unitMrp: number;
  unitPrice: number;
  quantity: number;
};

export type CouponRule = {
  code: string;
  title: string;
  discountType: "percent" | "flat";
  discountValue: number;
  minOrderValue: number;
  maxDiscount: number | null;
  categoryId: number | null;
  categoryName: string | null;
  firstOrderOnly: boolean;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export type CouponContext = {
  now: Date;
  /** True when the shopper already has at least one non-cancelled order. */
  hasPreviousOrders: boolean;
};

export type CouponResult =
  | { ok: true; code: string; title: string; discount: number; eligibleSubtotal: number }
  | { ok: false; code: string; reason: string };

export function evaluateCoupon(coupon: CouponRule, lines: PricingLine[], ctx: CouponContext): CouponResult {
  const code = coupon.code.toUpperCase();
  const fail = (reason: string): CouponResult => ({ ok: false, code, reason });

  if (!coupon.isActive) return fail("This coupon is no longer active.");
  if (coupon.startsAt && new Date(coupon.startsAt) > ctx.now) return fail("This coupon is not active yet.");
  if (coupon.endsAt && new Date(coupon.endsAt) < ctx.now) return fail("This coupon has expired.");
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    return fail("This coupon has reached its usage limit.");
  }
  if (coupon.firstOrderOnly && ctx.hasPreviousOrders) return fail("This coupon is valid on your first order only.");

  const eligibleSubtotal = lines
    .filter((line) => coupon.categoryId == null || line.categoryId === coupon.categoryId)
    .reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  if (eligibleSubtotal <= 0) {
    return fail(
      coupon.categoryName
        ? `Add ${coupon.categoryName.toLowerCase()} products to use this coupon.`
        : "Add items to your cart to use this coupon.",
    );
  }
  if (eligibleSubtotal < coupon.minOrderValue) {
    const shortBy = formatINR(coupon.minOrderValue - eligibleSubtotal);
    return fail(
      coupon.categoryName
        ? `Add ${shortBy} more of ${coupon.categoryName.toLowerCase()} to use this coupon.`
        : `Add ${shortBy} more to use this coupon.`,
    );
  }

  let discount =
    coupon.discountType === "percent"
      ? Math.floor((eligibleSubtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  if (coupon.maxDiscount != null) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.max(0, Math.min(discount, eligibleSubtotal));

  return { ok: true, code, title: coupon.title, discount, eligibleSubtotal };
}

export type Totals = {
  itemCount: number;
  /** Sum of MRP × quantity. */
  mrpTotal: number;
  /** Sum of selling price × quantity. */
  itemsSubtotal: number;
  /** MRP total − selling total. */
  productDiscount: number;
  couponDiscount: number;
  shippingFee: number;
  total: number;
  /** Product discount + coupon discount. */
  totalSavings: number;
  /** Remaining order value needed for free shipping (0 when already free). */
  amountToFreeShipping: number;
};

export function computeTotals(lines: PricingLine[], couponDiscount = 0): Totals {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const mrpTotal = lines.reduce((sum, line) => sum + line.unitMrp * line.quantity, 0);
  const itemsSubtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const productDiscount = mrpTotal - itemsSubtotal;
  const coupon = Math.max(0, Math.min(couponDiscount, itemsSubtotal));
  const afterDiscounts = itemsSubtotal - coupon;
  const qualifiesForFree = afterDiscounts >= SHIPPING_RULES.freeShippingThreshold;
  const shippingFee = itemCount === 0 || qualifiesForFree ? 0 : SHIPPING_RULES.shippingFee;

  return {
    itemCount,
    mrpTotal,
    itemsSubtotal,
    productDiscount,
    couponDiscount: coupon,
    shippingFee,
    total: afterDiscounts + shippingFee,
    totalSavings: productDiscount + coupon,
    amountToFreeShipping: itemCount === 0 || qualifiesForFree ? 0 : SHIPPING_RULES.freeShippingThreshold - afterDiscounts,
  };
}
