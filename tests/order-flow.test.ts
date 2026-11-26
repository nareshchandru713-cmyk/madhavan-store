import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// A throwaway demo database for this file (must be set before the app modules load).
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdv-orders-"));
process.env.APP_ENV = "demo";
process.env.DATABASE_PATH = path.join(dir, "orders.sqlite");

const { db } = await import("@/lib/server-db");
const { priceCart } = await import("@/lib/data/cart");
const { cancelOrder, completeTestPayment, getOrderByNumber, OrderError, placeOrder } = await import("@/lib/data/orders");

type Ids = { userId: number; cartId: number };
let ids: Ids;

const address = { name: "Test Shopper", phone: "9000000999", line1: "1 Test Street", line2: "", landmark: "", city: "Pune", state: "Maharashtra", pincode: "411001" };
const one = async (sql: string, args: Array<string | number>) => Number(Object.values((await db().get<Record<string, number>>(sql, args)) ?? {})[0]);
const stockOf = (sku: string) => one("SELECT stock_quantity n FROM products WHERE sku = ?", [sku]);
const variantStock = (sku: string) => one("SELECT stock_quantity n FROM product_variants WHERE sku = ?", [sku]);
const productId = (sku: string) => one("SELECT id FROM products WHERE sku = ?", [sku]);
const variantId = (sku: string) => one("SELECT id FROM product_variants WHERE sku = ?", [sku]);
const couponUses = (code: string) => one("SELECT used_count n FROM coupons WHERE code = ?", [code]);

async function fillCart(items: Array<{ sku: string; variant?: string; qty: number }>, coupon: string | null = null) {
  await db().run("DELETE FROM cart_items WHERE cart_id = ?", [ids.cartId]);
  await db().run("UPDATE carts SET coupon_code = ? WHERE id = ?", [coupon, ids.cartId]);
  for (const it of items) {
    await db().run("INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)", [
      ids.cartId,
      await productId(it.sku),
      it.variant ? await variantId(it.variant) : null,
      it.qty,
    ]);
  }
}

beforeAll(async () => {
  // First access seeds the empty demo database automatically.
  const userId = (
    await db().run("INSERT INTO users (email, name, phone, password_hash, role) VALUES ('flow@test.example', 'Flow Tester', '9000000999', 'x', 'customer')")
  ).lastInsertRowid;
  const cartId = (await db().run("INSERT INTO carts (user_id) VALUES (?)", [userId])).lastInsertRowid;
  ids = { userId, cartId };
});

afterAll(() => {
  db().close();
  fs.rmSync(dir, { recursive: true, force: true });
});

const user = () => ({ id: ids.userId, name: "Flow Tester", email: "flow@test.example", phone: "9000000999" });

describe("cart → checkout → order", () => {
  it("auto-seeded the demo store on first access", async () => {
    expect((await db().get<{ n: number }>("SELECT COUNT(*) n FROM products"))?.n).toBe(80);
  });

  it("returns plain row objects (safe to pass to Client Components)", async () => {
    const rows = await db().all("SELECT url, alt FROM product_images LIMIT 2");
    const one = await db().get("SELECT id FROM products LIMIT 1");
    for (const row of [...rows, one]) expect(Object.getPrototypeOf(row)).toBe(Object.prototype);
  });

  it("prices the cart with variant prices, coupon and free delivery", async () => {
    await fillCart(
      [
        { sku: "GR-RIC-001", variant: "GR-RIC-001-1KG", qty: 2 }, // ₹129 × 2 (variant price)
        { sku: "GR-PUL-001", qty: 3 }, // ₹159 × 3
        { sku: "HH-CLN-002", qty: 1 }, // ₹99 (household, not eligible)
      ],
      "GROCERY15",
    );
    const cart = await priceCart(ids.cartId, ids.userId);
    expect(cart.totals.itemsSubtotal).toBe(2 * 12_900 + 3 * 15_900 + 9_900);
    expect(cart.totals.mrpTotal).toBe(2 * 15_900 + 3 * 18_500 + 12_500);
    expect(cart.coupon).toMatchObject({ ok: true, eligibleSubtotal: 2 * 12_900 + 3 * 15_900 });
    expect(cart.totals.couponDiscount).toBe(Math.floor(((2 * 12_900 + 3 * 15_900) * 15) / 100));
    expect(cart.totals.shippingFee).toBe(0);
    expect(cart.totals.total).toBe(cart.totals.itemsSubtotal - cart.totals.couponDiscount);
  });

  it("places a COD order for exactly the priced amount and updates stock, coupon and cart", async () => {
    const cart = await priceCart(ids.cartId, ids.userId);
    const riceBefore = await variantStock("GR-RIC-001-1KG");
    const dalBefore = await stockOf("GR-PUL-001");
    const couponBefore = await couponUses("GROCERY15");

    const { orderNumber, status } = await placeOrder({ user: user(), cartId: ids.cartId, address, paymentMethod: "cod", expectedTotal: cart.totals.total });
    expect(status).toBe("confirmed");
    const order = (await getOrderByNumber(orderNumber))!;
    expect(order.total).toBe(cart.totals.total);
    expect(order.couponDiscount).toBe(cart.totals.couponDiscount);
    expect(order.items.reduce((s, i) => s + i.lineTotal, 0)).toBe(order.itemsSubtotal);
    expect(order.paymentStatus).toBe("cod_pending");
    expect(order.isDemo).toBe(false);
    expect(order.isTestMode).toBe(true);
    expect(await variantStock("GR-RIC-001-1KG")).toBe(riceBefore - 2);
    expect(await stockOf("GR-PUL-001")).toBe(dalBefore - 3);
    expect(await couponUses("GROCERY15")).toBe(couponBefore + 1);
    expect((await priceCart(ids.cartId, ids.userId)).lines).toHaveLength(0);

    await cancelOrder(order.id, { userId: ids.userId, isAdmin: false }, "test cancel");
    expect((await getOrderByNumber(orderNumber))!.status).toBe("cancelled");
    expect(await variantStock("GR-RIC-001-1KG")).toBe(riceBefore);
    expect(await stockOf("GR-PUL-001")).toBe(dalBefore);
    expect(await couponUses("GROCERY15")).toBe(couponBefore);
  });

  it("charges ₹49 delivery on small orders", async () => {
    await fillCart([{ sku: "GR-SLT-001", qty: 2 }]); // ₹56
    const cart = await priceCart(ids.cartId, ids.userId);
    expect(cart.totals.shippingFee).toBe(4_900);
    expect(cart.totals.total).toBe(5_600 + 4_900);
  });

  it("runs the test-mode online payment flow", async () => {
    await fillCart([{ sku: "EL-HPH-001", qty: 1 }]);
    const cart = await priceCart(ids.cartId, ids.userId);
    const { orderNumber, status } = await placeOrder({ user: user(), cartId: ids.cartId, address, paymentMethod: "test_online", expectedTotal: cart.totals.total });
    expect(status).toBe("pending_payment");
    expect((await completeTestPayment(orderNumber, ids.userId, "failure")).paymentStatus).toBe("failed");
    await db().run("UPDATE orders SET payment_status = 'pending' WHERE order_number = ?", [orderNumber]);
    const paid = await completeTestPayment(orderNumber, ids.userId, "success");
    expect(paid.status).toBe("confirmed");
    expect(paid.paymentStatus).toBe("test_paid");
    expect(paid.paymentReference).toMatch(/^TEST-/);
    expect(paid.total).toBe(299_900);
  });

  it("refuses to sell more than is in stock, and rejects stale totals", async () => {
    await fillCart([{ sku: "GR-BEV-002", qty: 1 }]); // filter coffee is out of stock
    await expect(placeOrder({ user: user(), cartId: ids.cartId, address, paymentMethod: "cod" })).rejects.toThrow(OrderError);

    await fillCart([{ sku: "EL-ACC-001", qty: 1 }]);
    await expect(placeOrder({ user: user(), cartId: ids.cartId, address, paymentMethod: "cod", expectedTotal: 1 })).rejects.toThrow(/Prices in your cart changed/);
    // A failed order leaves the cart and stock untouched (the transaction rolled back).
    expect((await priceCart(ids.cartId, ids.userId)).lines).toHaveLength(1);
  });

  it("refuses a coupon that no longer applies", async () => {
    await fillCart([{ sku: "GR-SLT-001", qty: 1 }], "FLAT150");
    const cart = await priceCart(ids.cartId, ids.userId);
    expect(cart.coupon?.ok).toBe(false);
    await expect(placeOrder({ user: user(), cartId: ids.cartId, address, paymentMethod: "cod" })).rejects.toThrow(/FLAT150/);
  });
});

describe("account, reviews and admin catalogue edits", () => {
  const home = { label: "Home", fullName: "Flow Tester", phone: "9000000999", line1: "1 Test Street", line2: "", landmark: "", city: "Pune", state: "Maharashtra", pincode: "411001" };

  it("saves addresses with exactly one default and toggles the wishlist", async () => {
    const { createAddress, deleteAddress, getWishlistIds, listAddresses, setDefaultAddress, toggleWishlistItem } = await import("@/lib/data/account");
    const first = await createAddress(ids.userId, { ...home, isDefault: false });
    const second = await createAddress(ids.userId, { ...home, label: "Work", isDefault: true });
    const defaults = async () => (await listAddresses(ids.userId)).filter((a) => a.isDefault).map((a) => a.id);
    expect(await defaults()).toEqual([second]);
    await setDefaultAddress(ids.userId, first);
    expect(await defaults()).toEqual([first]);
    await deleteAddress(ids.userId, first);
    expect((await listAddresses(ids.userId)).map((a) => a.id)).toEqual([second]);
    expect(await defaults()).toEqual([second]);

    const pid = await productId("HH-CLN-002");
    expect(await toggleWishlistItem(ids.userId, pid)).toBe(true);
    expect((await getWishlistIds(ids.userId)).has(pid)).toBe(true);
    expect(await toggleWishlistItem(ids.userId, pid)).toBe(false);
    expect((await getWishlistIds(ids.userId)).has(pid)).toBe(false);
  });

  it("publishes one customer review per product and updates the rating count", async () => {
    const { getUserReview, upsertReview } = await import("@/lib/data/reviews");
    const pid = await productId("HH-CLN-002");
    const ratingCount = () => one("SELECT rating_count n FROM products WHERE id = ?", [pid]);
    const before = await ratingCount();
    await upsertReview({ productId: pid, userId: ids.userId, displayName: "Flow T.", rating: 4, title: "Works well", body: "Cleans the floor nicely and smells fresh." });
    await upsertReview({ productId: pid, userId: ids.userId, displayName: "Flow T.", rating: 5, title: "Even better", body: "Second week in: excellent value for money." });
    expect(await getUserReview(pid, ids.userId)).toMatchObject({ rating: 5, title: "Even better", isDemo: false, isVerifiedPurchase: false });
    expect(await ratingCount()).toBe(before + 1);
  });

  it("creates, edits and deletes a product with options", async () => {
    const { deleteProduct, saveProduct } = await import("@/lib/data/admin");
    const { getProductById } = await import("@/lib/data/catalog");
    const sub = (await db().get<{ id: number; category_id: number }>("SELECT s.id, s.category_id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.slug = 'household' LIMIT 1"))!;
    const base = {
      name: "Flow Test Bottle",
      slug: "",
      sku: "HH-FLW-001",
      brand: "Flowware",
      categoryId: sub.category_id,
      subcategoryId: sub.id,
      shortDescription: "A bottle used by the tests.",
      description: "Created and deleted by the automated order-flow tests.",
      highlights: [],
      specifications: [{ label: "Capacity", value: "1 L" }],
      tags: ["bottle"],
      originalPrice: 89_900,
      sellingPrice: 64_900,
      stock: 0,
      lowStockThreshold: 5,
      variantLabel: "Colour",
      images: [{ url: "/images/placeholders/household.svg", alt: "" }],
      isActive: true,
      isFeatured: false,
      isNewArrival: true,
    };
    const id = await saveProduct(
      {
        ...base,
        variants: [
          { name: "Teal", sku: "HH-FLW-001-TEAL", originalPrice: null, sellingPrice: null, stock: 10 },
          { name: "Black", sku: "HH-FLW-001-BLK", originalPrice: null, sellingPrice: null, stock: 4 },
        ],
      },
      ids.userId,
    );
    let product = (await getProductById(id))!;
    expect(product.slug).toBe("flow-test-bottle");
    expect(product.stock).toBe(14);
    expect(product.variants.map((v) => v.name)).toEqual(["Teal", "Black"]);

    // Drop the Black option and change the price.
    const teal = product.variants.find((v) => v.name === "Teal")!;
    await saveProduct({ ...base, sellingPrice: 59_900, variants: [{ id: teal.id, name: "Teal", sku: "HH-FLW-001-TEAL", originalPrice: null, sellingPrice: null, stock: 12 }] }, ids.userId, id);
    product = (await getProductById(id))!;
    expect(product.sellingPrice).toBe(59_900);
    expect(product.stock).toBe(12);
    expect(product.variants).toHaveLength(1);

    await deleteProduct(id);
    expect(await getProductById(id)).toBeNull();
    expect(await one("SELECT COUNT(*) n FROM product_variants WHERE product_id = ?", [id])).toBe(0);
    expect(await one("SELECT COUNT(*) n FROM product_search WHERE rowid = ?", [id])).toBe(0);
  });
});
