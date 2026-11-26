import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db, type Queryable } from "@/lib/server-db";
import { nowIso } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { MAX_QTY_PER_LINE, computeTotals, discountPercent, evaluateCoupon, type CouponResult, type PricingLine, type Totals } from "@/lib/pricing";
import { getCoupon } from "./coupons";

export const CART_COOKIE = "mdv_cart";

export type CartLine = {
  itemId: number;
  productId: number;
  variantId: number | null;
  slug: string;
  sku: string;
  name: string;
  brandName: string;
  categoryId: number;
  categorySlug: string;
  variantLabel: string;
  variantName: string | null;
  image: string | null;
  imageAlt: string;
  unitMrp: number;
  unitPrice: number;
  discountPercent: number;
  quantity: number;
  /** Quantity that can actually be bought (limited by stock). */
  purchasableQty: number;
  stock: number;
  isActive: boolean;
  issue: string | null;
  lineTotal: number;
  lineMrp: number;
};

export type CartView = {
  id: number | null;
  lines: CartLine[];
  couponCode: string | null;
  coupon: CouponResult | null;
  totals: Totals;
  /** True when every line can be purchased as shown. */
  canCheckout: boolean;
  isDemo: boolean;
};

type Row = Record<string, unknown>;

/** Find the current shopper's cart without creating one (safe in Server Components). */
export async function findCartId(): Promise<number | null> {
  const user = await getCurrentUser();
  if (user) {
    return (await db().get<{ id: number }>("SELECT id FROM carts WHERE user_id = ?", [user.id]))?.id ?? null;
  }
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token) return null;
  return (await db().get<{ id: number }>("SELECT id FROM carts WHERE token = ? AND user_id IS NULL", [token]))?.id ?? null;
}

/** Get or create the shopper's cart (Server Actions only — may set a cookie). */
export async function getOrCreateCartId(): Promise<number> {
  const existing = await findCartId();
  if (existing) return existing;
  const user = await getCurrentUser();
  if (user) {
    // Two quick requests may race to create the cart; the unique user_id keeps a single one.
    await db().run("INSERT INTO carts (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING", [user.id]);
    const row = await db().get<{ id: number }>("SELECT id FROM carts WHERE user_id = ?", [user.id]);
    if (!row) throw new Error("Could not create a cart.");
    return row.id;
  }
  const token = crypto.randomBytes(24).toString("base64url");
  const id = (await db().run("INSERT INTO carts (token) VALUES (?)", [token])).lastInsertRowid;
  (await cookies()).set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return id;
}

export async function hasPreviousOrders(userId: number | null | undefined, q: Queryable = db()): Promise<boolean> {
  if (!userId) return false;
  return Boolean(await q.get("SELECT 1 AS found FROM orders WHERE user_id = ? AND status <> 'cancelled' LIMIT 1", [userId]));
}

export async function loadCartLines(cartId: number, q: Queryable = db()): Promise<CartLine[]> {
  const rows = await q.all<Row>(
    `
      SELECT ci.id AS item_id, ci.quantity, ci.product_id, ci.variant_id,
             p.slug, p.sku, p.name, p.is_active, p.category_id, p.variant_label,
             p.original_price, p.selling_price, p.stock_quantity,
             b.name AS brand_name, c.slug AS category_slug,
             v.sku AS variant_sku, v.name AS variant_name, v.original_price AS v_original, v.selling_price AS v_selling, v.stock_quantity AS v_stock,
             (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image,
             (SELECT alt FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_alt,
             EXISTS (SELECT 1 FROM product_variants x WHERE x.product_id = p.id) AS has_variants
        FROM cart_items ci
        JOIN products p ON p.id = ci.product_id
        JOIN brands b ON b.id = p.brand_id
        JOIN categories c ON c.id = p.category_id
        LEFT JOIN product_variants v ON v.id = ci.variant_id
       WHERE ci.cart_id = ?
       ORDER BY ci.added_at, ci.id`,
    [cartId],
  );

  return rows.map((r) => {
    const hasVariant = r.variant_id != null;
    const unitMrp = hasVariant && r.v_selling != null ? Number(r.v_original) : Number(r.original_price);
    const unitPrice = hasVariant && r.v_selling != null ? Number(r.v_selling) : Number(r.selling_price);
    const stock = hasVariant ? Number(r.v_stock) : Number(r.stock_quantity);
    const quantity = Number(r.quantity);
    const isActive = Boolean(r.is_active);
    let issue: string | null = null;
    let purchasableQty = Math.min(quantity, stock, MAX_QTY_PER_LINE);
    if (!isActive) {
      issue = "This product is no longer available.";
      purchasableQty = 0;
    } else if (!hasVariant && Boolean(r.has_variants)) {
      issue = "Please choose an option for this product.";
      purchasableQty = 0;
    } else if (stock <= 0) {
      issue = "Out of stock.";
      purchasableQty = 0;
    } else if (quantity > stock) {
      issue = `Only ${stock} left — quantity will be reduced to ${stock}.`;
    }
    return {
      itemId: Number(r.item_id),
      productId: Number(r.product_id),
      variantId: hasVariant ? Number(r.variant_id) : null,
      slug: String(r.slug),
      sku: String(r.variant_sku ?? r.sku),
      name: String(r.name),
      brandName: String(r.brand_name),
      categoryId: Number(r.category_id),
      categorySlug: String(r.category_slug),
      variantLabel: String(r.variant_label ?? ""),
      variantName: (r.variant_name as string | null) ?? null,
      image: (r.image as string | null) ?? null,
      imageAlt: String(r.image_alt ?? r.name),
      unitMrp,
      unitPrice,
      discountPercent: discountPercent(unitMrp, unitPrice),
      quantity,
      purchasableQty,
      stock,
      isActive,
      issue,
      lineTotal: unitPrice * purchasableQty,
      lineMrp: unitMrp * purchasableQty,
    };
  });
}

export function pricingLines(lines: CartLine[]): PricingLine[] {
  return lines
    .filter((l) => l.purchasableQty > 0)
    .map((l) => ({ categoryId: l.categoryId, unitMrp: l.unitMrp, unitPrice: l.unitPrice, quantity: l.purchasableQty }));
}

/** Price a cart. Pass the transaction handle when pricing inside a transaction (order placement). */
export async function priceCart(cartId: number | null, userId: number | null, now = new Date(), q: Queryable = db()): Promise<CartView> {
  if (!cartId) {
    return { id: null, lines: [], couponCode: null, coupon: null, totals: computeTotals([]), canCheckout: false, isDemo: false };
  }
  const cart = await q.get<{ coupon_code: string | null; is_demo: number }>("SELECT coupon_code, is_demo FROM carts WHERE id = ?", [cartId]);
  const lines = await loadCartLines(cartId, q);
  const priced = pricingLines(lines);
  let coupon: CouponResult | null = null;
  const couponCode = cart?.coupon_code ?? null;
  if (couponCode) {
    const rule = await getCoupon(couponCode, q);
    coupon = rule
      ? evaluateCoupon(rule, priced, { now, hasPreviousOrders: await hasPreviousOrders(userId, q) })
      : { ok: false, code: couponCode.toUpperCase(), reason: "This coupon code doesn't exist." };
  }
  const totals = computeTotals(priced, coupon?.ok ? coupon.discount : 0);
  const canCheckout = lines.length > 0 && lines.every((l) => l.purchasableQty > 0 && l.purchasableQty === l.quantity);
  return { id: cartId, lines, couponCode, coupon, totals, canCheckout, isDemo: Boolean(cart?.is_demo) };
}

export async function getCart(): Promise<CartView> {
  const user = await getCurrentUser();
  return priceCart(await findCartId(), user?.id ?? null);
}

export async function getCartCount(): Promise<number> {
  const cartId = await findCartId();
  if (!cartId) return 0;
  const row = await db().get<{ n: number }>("SELECT COALESCE(SUM(quantity), 0) AS n FROM cart_items WHERE cart_id = ?", [cartId]);
  return Number(row?.n ?? 0);
}

/** After sign-in: fold the guest cart into the user's cart and drop the guest cart. */
export async function mergeGuestCart(userId: number): Promise<void> {
  const store = await cookies();
  const token = store.get(CART_COOKIE)?.value;
  if (!token) return;
  store.delete(CART_COOKIE);
  await db().tx(async (q) => {
    const guest = await q.get<{ id: number; coupon_code: string | null }>("SELECT id, coupon_code FROM carts WHERE token = ? AND user_id IS NULL", [token]);
    if (!guest) return;
    const userCart = await q.get<{ id: number }>("SELECT id FROM carts WHERE user_id = ?", [userId]);
    if (!userCart) {
      await q.run("UPDATE carts SET user_id = ?, token = NULL, updated_at = ? WHERE id = ?", [userId, nowIso(), guest.id]);
      return;
    }
    const items = await q.all<{ product_id: number; variant_id: number | null; quantity: number }>(
      "SELECT product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?",
      [guest.id],
    );
    for (const it of items) {
      const existing = await q.get<{ id: number; quantity: number }>(
        "SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND IFNULL(variant_id, 0) = IFNULL(?, 0)",
        [userCart.id, it.product_id, it.variant_id],
      );
      if (existing) {
        await q.run("UPDATE cart_items SET quantity = ? WHERE id = ?", [Math.min(MAX_QTY_PER_LINE, existing.quantity + it.quantity), existing.id]);
      } else {
        await q.run("INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)", [userCart.id, it.product_id, it.variant_id, it.quantity]);
      }
    }
    if (guest.coupon_code) await q.run("UPDATE carts SET coupon_code = COALESCE(coupon_code, ?) WHERE id = ?", [guest.coupon_code, userCart.id]);
    await q.run("DELETE FROM cart_items WHERE cart_id = ?", [guest.id]);
    await q.run("DELETE FROM carts WHERE id = ?", [guest.id]);
  });
}
