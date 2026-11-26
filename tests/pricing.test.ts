import { describe, expect, it } from "vitest";
import { computeTotals, discountPercent, evaluateCoupon, SHIPPING_RULES, type CouponRule, type PricingLine } from "@/lib/pricing";
import { formatINR, paiseToInput, parseRupeesToPaise } from "@/lib/money";

const line = (unitMrp: number, unitPrice: number, quantity: number, categoryId = 1): PricingLine => ({ unitMrp, unitPrice, quantity, categoryId });

const coupon = (overrides: Partial<CouponRule> = {}): CouponRule => ({
  code: "TEST10",
  title: "Test",
  discountType: "percent",
  discountValue: 10,
  minOrderValue: 0,
  maxDiscount: null,
  categoryId: null,
  categoryName: null,
  firstOrderOnly: false,
  startsAt: null,
  endsAt: null,
  usageLimit: null,
  usedCount: 0,
  isActive: true,
  ...overrides,
});

const ctx = { now: new Date("2026-11-24T10:00:00Z"), hasPreviousOrders: false };

describe("money", () => {
  it("formats rupees in the Indian numbering system", () => {
    expect(formatINR(149_900)).toBe("₹1,499");
    expect(formatINR(1_999_900)).toBe("₹19,999");
    expect(formatINR(18_390)).toBe("₹183.90");
    expect(formatINR(0)).toBe("₹0");
  });

  it("parses typed rupee amounts into paise without floating point errors", () => {
    expect(parseRupeesToPaise("1499")).toBe(149_900);
    expect(parseRupeesToPaise("₹ 1,499.50")).toBe(149_950);
    expect(parseRupeesToPaise("0.1")).toBe(10);
    expect(parseRupeesToPaise("19.99")).toBe(1_999);
    expect(parseRupeesToPaise("abc")).toBeNull();
    expect(parseRupeesToPaise("-5")).toBeNull();
    expect(paiseToInput(149_950)).toBe("1499.50");
    expect(paiseToInput(149_900)).toBe("1499");
  });
});

describe("discountPercent", () => {
  it("rounds down so savings are never overstated", () => {
    expect(discountPercent(2_499_900, 1_999_900)).toBe(20);
    expect(discountPercent(299_900, 149_900)).toBe(50); // 50.0166…
    expect(discountPercent(18_500, 15_900)).toBe(14); // 14.05…
    expect(discountPercent(399_900, 249_900)).toBe(37); // 37.5 → 37
    expect(discountPercent(14_500, 14_500)).toBe(0);
  });
});

describe("computeTotals", () => {
  it("sums MRP, selling price and product discount", () => {
    const t = computeTotals([line(599_900, 299_900, 1), line(27_500, 23_500, 2)]);
    expect(t.itemCount).toBe(3);
    expect(t.mrpTotal).toBe(599_900 + 55_000);
    expect(t.itemsSubtotal).toBe(299_900 + 47_000);
    expect(t.productDiscount).toBe(t.mrpTotal - t.itemsSubtotal);
    expect(t.shippingFee).toBe(0);
    expect(t.total).toBe(346_900);
  });

  it("charges delivery below the free-shipping threshold", () => {
    const t = computeTotals([line(4_900, 4_900, 2)]); // ₹98
    expect(t.shippingFee).toBe(SHIPPING_RULES.shippingFee);
    expect(t.total).toBe(9_800 + 4_900);
    expect(t.amountToFreeShipping).toBe(SHIPPING_RULES.freeShippingThreshold - 9_800);
  });

  it("gives free delivery exactly at the threshold", () => {
    const t = computeTotals([line(49_900, 49_900, 1)]);
    expect(t.shippingFee).toBe(0);
    expect(t.amountToFreeShipping).toBe(0);
  });

  it("applies the coupon before deciding delivery charges", () => {
    const t = computeTotals([line(60_000, 55_000, 1)], 10_000); // ₹550 − ₹100 = ₹450 < ₹499
    expect(t.couponDiscount).toBe(10_000);
    expect(t.shippingFee).toBe(4_900);
    expect(t.total).toBe(45_000 + 4_900);
    expect(t.totalSavings).toBe(5_000 + 10_000);
  });

  it("never lets a coupon exceed the order value", () => {
    const t = computeTotals([line(10_000, 10_000, 1)], 50_000);
    expect(t.couponDiscount).toBe(10_000);
    expect(t.total).toBe(4_900);
  });

  it("is zero for an empty cart", () => {
    expect(computeTotals([])).toMatchObject({ itemCount: 0, total: 0, shippingFee: 0 });
  });
});

describe("evaluateCoupon", () => {
  it("applies a percentage discount with a cap", () => {
    const r = evaluateCoupon(coupon({ discountValue: 20, maxDiscount: 100_000 }), [line(8_299_000, 8_299_000, 1)], ctx);
    expect(r).toMatchObject({ ok: true, discount: 100_000 });
  });

  it("floors percentage discounts to whole paise", () => {
    const r = evaluateCoupon(coupon({ discountValue: 15 }), [line(122_600, 122_600, 1)], ctx);
    expect(r).toMatchObject({ ok: true, discount: 18_390 });
  });

  it("applies flat discounts", () => {
    const r = evaluateCoupon(coupon({ discountType: "flat", discountValue: 15_000, minOrderValue: 99_900 }), [line(129_900, 129_900, 1)], ctx);
    expect(r).toMatchObject({ ok: true, discount: 15_000 });
  });

  it("enforces the minimum order value and says how much more to add", () => {
    const r = evaluateCoupon(coupon({ minOrderValue: 99_900 }), [line(50_000, 50_000, 1)], ctx);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("₹499");
  });

  it("only discounts items in the coupon's category", () => {
    const groceryCoupon = coupon({ discountValue: 15, categoryId: 3, categoryName: "Groceries", minOrderValue: 60_000, maxDiscount: 20_000 });
    const lines = [line(299_900, 299_900, 1, 1), line(54_900, 54_900, 1, 3), line(15_900, 15_900, 1, 3)];
    const r = evaluateCoupon(groceryCoupon, lines, ctx);
    expect(r).toMatchObject({ ok: true, eligibleSubtotal: 70_800, discount: 10_620 });
    const notEnough = evaluateCoupon(groceryCoupon, [line(299_900, 299_900, 1, 1), line(15_900, 15_900, 1, 3)], ctx);
    expect(notEnough.ok).toBe(false);
  });

  it("rejects expired, future, disabled, exhausted and repeat-customer coupons", () => {
    const lines = [line(500_000, 500_000, 1)];
    expect(evaluateCoupon(coupon({ endsAt: "2026-11-01T00:00:00Z" }), lines, ctx).ok).toBe(false);
    expect(evaluateCoupon(coupon({ startsAt: "2026-12-01T00:00:00Z" }), lines, ctx).ok).toBe(false);
    expect(evaluateCoupon(coupon({ isActive: false }), lines, ctx).ok).toBe(false);
    expect(evaluateCoupon(coupon({ usageLimit: 5, usedCount: 5 }), lines, ctx).ok).toBe(false);
    expect(evaluateCoupon(coupon({ firstOrderOnly: true }), lines, { ...ctx, hasPreviousOrders: true }).ok).toBe(false);
    expect(evaluateCoupon(coupon({ firstOrderOnly: true }), lines, ctx).ok).toBe(true);
  });
});
