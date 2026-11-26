import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openDatabase, setMeta, type DB } from "@/lib/db";
import { runSeed, SeedRefusedError } from "@/lib/seed";

let dir: string;
let db: DB;

const count = async (sql: string) => Number((await db.get<{ n: number }>(sql))?.n);
const fileUrl = (name: string) => `file:${path.join(dir, name)}`;

beforeAll(async () => {
  process.env.APP_ENV = "demo";
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdv-seed-"));
  db = await openDatabase(fileUrl("seed.sqlite"));
});

afterAll(() => {
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("database seed", () => {
  it("populates the full demo store", async () => {
    const report = await runSeed(db, { mode: "full" });
    expect(report.productsInserted).toBe(80);
    expect(await count("SELECT COUNT(*) n FROM categories")).toBe(4);
    expect(await count("SELECT COUNT(*) n FROM subcategories")).toBe(40);
    expect(await count("SELECT COUNT(*) n FROM products")).toBe(80);
    expect(await count("SELECT COUNT(*) n FROM product_images")).toBeGreaterThanOrEqual(80);
    expect(await count("SELECT COUNT(*) n FROM product_variants")).toBeGreaterThan(50);
    expect(await count("SELECT COUNT(*) n FROM banners")).toBeGreaterThanOrEqual(10);
    expect(await count("SELECT COUNT(*) n FROM users WHERE is_demo = 1")).toBe(9);
    expect(await count("SELECT COUNT(*) n FROM orders WHERE is_demo = 1")).toBe(21);
    expect(await count("SELECT COUNT(*) n FROM reviews WHERE is_demo = 1")).toBeGreaterThan(300);
    expect(await count("SELECT COUNT(*) n FROM coupons")).toBe(8);
    expect(await count("SELECT COUNT(*) n FROM product_search")).toBe(80);
  });

  it("is idempotent — a second run inserts nothing and duplicates nothing", async () => {
    const tables = ["products", "product_variants", "product_images", "users", "orders", "order_items", "reviews", "coupons", "banners", "inventory_movements", "cart_items", "wishlist_items"];
    const before = await Promise.all(tables.map(async (t) => [t, await count(`SELECT COUNT(*) n FROM ${t}`)] as const));
    const report = await runSeed(db, { mode: "full" });
    expect(report.productsInserted ?? 0).toBe(0);
    expect(report.users ?? 0).toBe(0);
    expect(report.orders ?? 0).toBe(0);
    expect(report.reviews ?? 0).toBe(0);
    for (const [table, n] of before) expect(await count(`SELECT COUNT(*) n FROM ${table}`), table).toBe(n);
    expect(await count("SELECT COUNT(*) n FROM (SELECT sku FROM products GROUP BY sku HAVING COUNT(*) > 1)")).toBe(0);
  });

  it("does not overwrite admin edits on re-seed", async () => {
    await db.run("UPDATE products SET selling_price = 1234500, name = 'Edited by admin' WHERE sku = 'EL-SPH-001'");
    await runSeed(db, { mode: "full" });
    const row = await db.get<{ name: string; selling_price: number }>("SELECT name, selling_price FROM products WHERE sku = 'EL-SPH-001'");
    expect(row).toEqual({ name: "Edited by admin", selling_price: 1234500 });
  });

  it("stores consistent prices, discounts and availability", async () => {
    expect(await count("SELECT COUNT(*) n FROM products WHERE selling_price > original_price")).toBe(0);
    expect(await count("SELECT COUNT(*) n FROM products WHERE discount_percent <> (original_price - selling_price) * 100 / original_price")).toBe(0);
    expect(await count("SELECT COUNT(*) n FROM products WHERE availability = 'out_of_stock' AND stock_quantity > 0")).toBe(0);
    // product stock equals the sum of its option stock
    expect(
      await count(`SELECT COUNT(*) n FROM products p WHERE EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id)
              AND p.stock_quantity <> (SELECT SUM(stock_quantity) FROM product_variants v WHERE v.product_id = p.id)`),
    ).toBe(0);
  });

  it("keeps demo order totals internally consistent", async () => {
    expect(await count("SELECT COUNT(*) n FROM orders WHERE items_subtotal <> (SELECT SUM(line_total) FROM order_items oi WHERE oi.order_id = orders.id)")).toBe(0);
    expect(await count("SELECT COUNT(*) n FROM orders WHERE total <> items_subtotal - coupon_discount + shipping_fee")).toBe(0);
    expect(await count("SELECT COUNT(*) n FROM orders WHERE product_discount <> mrp_total - items_subtotal")).toBe(0);
    expect(await count("SELECT COUNT(*) n FROM orders WHERE is_demo = 1 AND payment_status <> 'not_applicable'")).toBe(0);
  });

  it("reconciles the inventory log with current stock for simple products", async () => {
    const mismatches = await db.all<{ sku: string; stock_quantity: number; logged: number }>(
      `SELECT p.sku, p.stock_quantity, (SELECT SUM(change) FROM inventory_movements m WHERE m.product_id = p.id AND m.variant_id IS NULL) AS logged
         FROM products p WHERE NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id) AND p.sku <> 'EL-SPH-001'`,
    );
    expect(mismatches.length).toBeGreaterThan(30);
    for (const m of mismatches) expect(m.logged, m.sku).toBe(m.stock_quantity);
  });

  it("refuses demo data in a production database but allows catalogue-only seeding", async () => {
    const prodDb = await openDatabase(fileUrl("prod.sqlite"));
    await setMeta(prodDb, "environment", "production");
    await expect(runSeed(prodDb, { mode: "full" })).rejects.toThrow(SeedRefusedError);
    const report = await runSeed(prodDb, { mode: "catalog" });
    expect(report.productsInserted).toBe(80);
    expect((await prodDb.get<{ n: number }>("SELECT COUNT(*) n FROM users"))?.n).toBe(0);
    expect((await prodDb.get<{ n: number }>("SELECT COUNT(*) n FROM orders"))?.n).toBe(0);
    prodDb.close();
  });
});
