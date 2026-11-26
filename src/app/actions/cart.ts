"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server-db";
import { getCurrentUser } from "@/lib/auth/session";
import { findCartId, getOrCreateCartId, loadCartLines, pricingLines, hasPreviousOrders } from "@/lib/data/cart";
import { getCoupon } from "@/lib/data/coupons";
import { toggleWishlistItem } from "@/lib/data/account";
import { MAX_QTY_PER_LINE, evaluateCoupon } from "@/lib/pricing";
import type { ActionResult } from "@/lib/validation";
import { BROWSE_ONLY_MESSAGE, isBrowseOnly } from "@/lib/browse-only";

const addSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable().optional(),
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});

type StockInfo = { productId: number; variantId: number | null; stock: number; name: string };

async function resolveStock(productId: number, variantId: number | null | undefined): Promise<StockInfo | string> {
  const product = await db().get<{ id: number; name: string; is_active: number; stock_quantity: number; has_variants: number }>(
    "SELECT id, name, is_active, stock_quantity, EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = products.id) AS has_variants FROM products WHERE id = ?",
    [productId],
  );
  if (!product || !product.is_active) return "This product is no longer available.";
  if (product.has_variants) {
    if (!variantId) return "Please choose an option first.";
    const variant = await db().get<{ id: number; name: string; stock_quantity: number }>(
      "SELECT id, name, stock_quantity FROM product_variants WHERE id = ? AND product_id = ?",
      [variantId, productId],
    );
    if (!variant) return "That option isn't available.";
    return { productId, variantId: variant.id, stock: variant.stock_quantity, name: `${product.name} (${variant.name})` };
  }
  return { productId, variantId: null, stock: product.stock_quantity, name: product.name };
}

async function addLine(input: z.infer<typeof addSchema>): Promise<ActionResult<{ count: number }>> {
  if (isBrowseOnly()) return { ok: false, message: BROWSE_ONLY_MESSAGE };
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  const info = await resolveStock(parsed.data.productId, parsed.data.variantId);
  if (typeof info === "string") return { ok: false, message: info };
  if (info.stock <= 0) return { ok: false, message: "Sorry, this item is out of stock." };

  const cartId = await getOrCreateCartId();
  const existing = await db().get<{ id: number; quantity: number }>(
    "SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND IFNULL(variant_id, 0) = IFNULL(?, 0)",
    [cartId, info.productId, info.variantId],
  );
  const wanted = (existing?.quantity ?? 0) + parsed.data.quantity;
  const limit = Math.min(info.stock, MAX_QTY_PER_LINE);
  const finalQty = Math.min(wanted, limit);
  await db().batch([
    {
      // The unique (cart, product, option) index turns a second add into an update.
      sql: "INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET quantity = excluded.quantity",
      args: [cartId, info.productId, info.variantId, finalQty],
    },
    { sql: "UPDATE carts SET updated_at = ? WHERE id = ?", args: [new Date().toISOString(), cartId] },
  ]);
  const count = Number((await db().get<{ n: number }>("SELECT COALESCE(SUM(quantity), 0) AS n FROM cart_items WHERE cart_id = ?", [cartId]))?.n ?? 0);
  const message =
    finalQty < wanted
      ? `Only ${limit} can be added for this item — your cart now has ${finalQty}.`
      : "Added to your cart.";
  return { ok: true, message, data: { count } };
}

export async function addToCartAction(input: { productId: number; variantId?: number | null; quantity: number }): Promise<ActionResult<{ count: number }>> {
  const result = await addLine(input);
  if (result.ok) refresh();
  return result;
}

export async function buyNowAction(input: { productId: number; variantId?: number | null; quantity: number }): Promise<ActionResult> {
  const result = await addLine(input);
  if (!result.ok) return { ok: false, message: result.message };
  revalidatePath("/", "layout");
  redirect("/checkout");
}

async function ownedItem(itemId: number) {
  const cartId = await findCartId();
  if (!cartId) return null;
  const row = await db().get<{ id: number; cart_id: number; product_id: number; variant_id: number | null; quantity: number }>(
    "SELECT id, cart_id, product_id, variant_id, quantity FROM cart_items WHERE id = ? AND cart_id = ?",
    [itemId, cartId],
  );
  return row ?? null;
}

export async function updateCartItemAction(itemId: number, quantity: number): Promise<ActionResult> {
  const item = await ownedItem(itemId);
  if (!item) return { ok: false, message: "That item is no longer in your cart." };
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    await db().run("DELETE FROM cart_items WHERE id = ?", [item.id]);
    refresh();
    return { ok: true, message: "Item removed." };
  }
  const info = await resolveStock(item.product_id, item.variant_id);
  const limit = typeof info === "string" ? MAX_QTY_PER_LINE : Math.max(0, Math.min(info.stock, MAX_QTY_PER_LINE));
  const finalQty = Math.min(qty, limit);
  if (finalQty <= 0) {
    await db().run("DELETE FROM cart_items WHERE id = ?", [item.id]);
    refresh();
    return { ok: true, message: "Item removed — it is out of stock." };
  }
  await db().run("UPDATE cart_items SET quantity = ? WHERE id = ?", [finalQty, item.id]);
  refresh();
  return { ok: true, message: finalQty < qty ? `Only ${finalQty} available.` : undefined };
}

export async function removeCartItemAction(itemId: number): Promise<ActionResult> {
  const item = await ownedItem(itemId);
  if (item) await db().run("DELETE FROM cart_items WHERE id = ?", [item.id]);
  refresh();
  return { ok: true, message: "Item removed." };
}

export async function applyCouponAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) return { ok: false, message: "Enter a coupon code." };
  const cartId = await findCartId();
  if (!cartId) return { ok: false, message: "Your cart is empty." };
  const coupon = await getCoupon(code);
  if (!coupon) return { ok: false, message: `"${code}" isn't a valid coupon code.` };
  const user = await getCurrentUser();
  const lines = pricingLines(await loadCartLines(cartId));
  const result = evaluateCoupon(coupon, lines, { now: new Date(), hasPreviousOrders: await hasPreviousOrders(user?.id) });
  if (!result.ok) {
    if (coupon.firstOrderOnly && !user) {
      return { ok: false, message: "Sign in or create an account to use this first-order coupon." };
    }
    return { ok: false, message: result.reason };
  }
  await db().run("UPDATE carts SET coupon_code = ?, updated_at = ? WHERE id = ?", [coupon.code, new Date().toISOString(), cartId]);
  refresh();
  return { ok: true, message: `${coupon.code} applied — you save ₹${(result.discount / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}.` };
}

export async function removeCouponAction(): Promise<ActionResult> {
  const cartId = await findCartId();
  if (cartId) await db().run("UPDATE carts SET coupon_code = NULL WHERE id = ?", [cartId]);
  refresh();
  return { ok: true };
}

export async function toggleWishlistAction(productId: number): Promise<ActionResult<{ wishlisted: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to save items to your wishlist." };
  const product = await db().get("SELECT id FROM products WHERE id = ?", [productId]);
  if (!product) return { ok: false, message: "Product not found." };
  const wishlisted = await toggleWishlistItem(user.id, productId);
  refresh();
  return { ok: true, data: { wishlisted }, message: wishlisted ? "Saved to your wishlist." : "Removed from your wishlist." };
}

export async function moveWishlistToCartAction(productId: number): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in." };
  const result = await addLine({ productId, quantity: 1 });
  if (!result.ok) return { ok: false, message: result.message };
  await db().run("DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?", [user.id, productId]);
  refresh();
  return { ok: true, message: "Moved to your cart." };
}
