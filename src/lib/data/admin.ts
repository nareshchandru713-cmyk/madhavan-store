import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";
import { db, type Queryable } from "@/lib/server-db";
import { nowIso } from "@/lib/db";
import { getUploadDir, uploadStorage } from "@/lib/env";
import { reindexProduct } from "@/lib/search-index";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/uploads";
import { CARD_SELECT, mapCard } from "./catalog";
import type { ProductCardData } from "./types";

type Row = Record<string, unknown>;

// ---------------------------------------------------------------- dashboard

export async function dashboardStats() {
  const q = db();
  const [products, orders, revenue, customers, reviews, recentOrders, lowStock, topSellers, byCategory] = await Promise.all([
    q.get<{ total: number; active: number; low: number; out: number; featured: number }>(`
      SELECT COUNT(*) total, SUM(is_active) active, SUM(availability = 'low_stock') low, SUM(availability = 'out_of_stock') out, SUM(is_featured) featured
        FROM products`),
    q.get<{ total: number; demo: number; real: number; pending: number; open: number }>(`
      SELECT COUNT(*) total, SUM(is_demo) demo, SUM(is_demo = 0) real, SUM(status = 'pending_payment') pending,
             SUM(status IN ('confirmed','processing','shipped')) open FROM orders`),
    q.get<{ real: number; demo: number }>(`
      SELECT COALESCE(SUM(CASE WHEN is_demo = 0 AND status <> 'cancelled' AND status <> 'pending_payment' THEN total END), 0) real,
             COALESCE(SUM(CASE WHEN is_demo = 1 AND status <> 'cancelled' THEN total END), 0) demo FROM orders`),
    q.get<{ total: number; demo: number }>("SELECT COUNT(*) total, SUM(is_demo) demo FROM users WHERE role = 'customer'"),
    q.get<{ total: number; demo: number }>("SELECT COUNT(*) total, SUM(is_demo) demo FROM reviews"),
    q.all<{ order_number: string; customer_name: string; status: string; total: number; is_demo: number; placed_at: string; item_count: number }>(
      "SELECT order_number, customer_name, status, total, is_demo, placed_at, item_count FROM orders ORDER BY placed_at DESC LIMIT 8",
    ),
    q.all<Row>(`${CARD_SELECT} WHERE p.availability <> 'in_stock' ORDER BY p.stock_quantity ASC, p.name LIMIT 10`),
    q.all<{ product_id: number | null; product_name: string; qty: number; revenue: number }>(`
      SELECT oi.product_id, oi.product_name, SUM(oi.quantity) qty, SUM(oi.line_total) revenue
        FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.status <> 'cancelled'
       GROUP BY oi.product_id, oi.product_name ORDER BY qty DESC, revenue DESC LIMIT 6`),
    q.all<{ name: string; slug: string; products: number; units: number; sales: number }>(`
      SELECT c.name, c.slug, COUNT(DISTINCT p.id) products, COALESCE(SUM(p.stock_quantity), 0) units,
             COALESCE((SELECT SUM(oi.line_total) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.category_id = c.id AND o.status <> 'cancelled'), 0) sales
        FROM categories c LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id ORDER BY c.sort_order`),
  ]);
  // Aggregates over empty tables return NULL sums; show them as zero.
  const zero = <T extends Record<string, unknown>>(row: T | undefined): { [K in keyof T]: number } =>
    Object.fromEntries(Object.entries(row ?? {}).map(([k, v]) => [k, Number(v ?? 0)])) as { [K in keyof T]: number };
  return {
    products: zero(products),
    orders: zero(orders),
    revenue: zero(revenue),
    customers: zero(customers),
    reviews: zero(reviews),
    recentOrders,
    lowStock: lowStock.map(mapCard),
    topSellers,
    byCategory,
  };
}

// ---------------------------------------------------------------- products

export type AdminProductFilter = { q?: string; category?: string; status?: "all" | "active" | "inactive"; stock?: "all" | "low" | "out"; page?: number };

export async function listProductsAdmin(filter: AdminProductFilter): Promise<{ items: ProductCardData[]; total: number; page: number; pageCount: number }> {
  const clauses: string[] = [];
  const params: Record<string, string | number> = {};
  if (filter.q?.trim()) {
    clauses.push("(p.name LIKE @q OR p.sku LIKE @q OR b.name LIKE @q OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.sku LIKE @q))");
    params.q = `%${filter.q.trim()}%`;
  }
  if (filter.category) {
    clauses.push("c.slug = @category");
    params.category = filter.category;
  }
  if (filter.status === "active") clauses.push("p.is_active = 1");
  if (filter.status === "inactive") clauses.push("p.is_active = 0");
  if (filter.stock === "low") clauses.push("p.availability = 'low_stock'");
  if (filter.stock === "out") clauses.push("p.availability = 'out_of_stock'");
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const perPage = 25;
  const total =
    (await db().get<{ n: number }>(`SELECT COUNT(*) n FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id ${where}`, params))?.n ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, filter.page ?? 1), pageCount);
  const rows = await db().all<Row>(`${CARD_SELECT} ${where} ORDER BY p.updated_at DESC, p.id DESC LIMIT @limit OFFSET @offset`, {
    ...params,
    limit: perPage,
    offset: (page - 1) * perPage,
  });
  return { items: rows.map(mapCard), total, page, pageCount };
}

export type ProductInput = {
  name: string;
  slug: string;
  sku: string;
  brand: string;
  categoryId: number;
  subcategoryId: number;
  shortDescription: string;
  description: string;
  highlights: string[];
  specifications: Array<{ label: string; value: string }>;
  tags: string[];
  originalPrice: number;
  sellingPrice: number;
  stock: number;
  lowStockThreshold: number;
  variantLabel: string;
  variants: Array<{ id?: number; name: string; sku: string; originalPrice: number | null; sellingPrice: number | null; stock: number }>;
  images: Array<{ url: string; alt: string }>;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
};

export class AdminError extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
  }
}

function slugifyName(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

async function uniqueSlug(q: Queryable, base: string, excludeId?: number): Promise<string> {
  const root = slugifyName(base) || "product";
  let slug = root;
  for (let i = 2; await q.get("SELECT 1 AS found FROM products WHERE slug = ? AND id <> ?", [slug, excludeId ?? -1]); i++) slug = `${root}-${i}`;
  return slug;
}

async function brandId(q: Queryable, name: string): Promise<number> {
  const slug = slugifyName(name);
  const existing = await q.get<{ id: number }>("SELECT id FROM brands WHERE slug = ? OR name = ? COLLATE NOCASE", [slug, name]);
  if (existing) return existing.id;
  return (await q.run("INSERT INTO brands (slug, name) VALUES (?, ?)", [slug, name])).lastInsertRowid;
}

const MOVE_SQL = `
  INSERT INTO inventory_movements (product_id, variant_id, change, reason, reference, note, balance_after, created_by)
  VALUES (?, ?, ?, ?, 'ADMIN', ?, ?, ?)`;

/** Detach a variant from carts, past orders and stock history before deleting it. */
async function deleteVariant(q: Queryable, variantId: number): Promise<void> {
  await q.run("DELETE FROM cart_items WHERE variant_id = ?", [variantId]);
  await q.run("UPDATE order_items SET variant_id = NULL WHERE variant_id = ?", [variantId]);
  await q.run("UPDATE inventory_movements SET variant_id = NULL WHERE variant_id = ?", [variantId]);
  await q.run("DELETE FROM product_variants WHERE id = ?", [variantId]);
}

/** Create or update a product with its variants, images, stock movements and search index entry. */
export async function saveProduct(input: ProductInput, adminId: number, id?: number): Promise<number> {
  return db().tx(async (q) => {
    const sub = await q.get("SELECT id FROM subcategories WHERE id = ? AND category_id = ?", [input.subcategoryId, input.categoryId]);
    if (!sub) throw new AdminError("Choose a subcategory that belongs to the selected category.", "subcategoryId");
    const skuClash = await q.get("SELECT id FROM products WHERE sku = ? COLLATE NOCASE AND id <> ?", [input.sku, id ?? -1]);
    if (skuClash) throw new AdminError("Another product already uses this SKU.", "sku");
    if (input.slug) {
      const slugClash = await q.get("SELECT id FROM products WHERE slug = ? AND id <> ?", [input.slug, id ?? -1]);
      if (slugClash) throw new AdminError("Another product already uses this URL slug.", "slug");
    }
    for (const v of input.variants) {
      const clash = await q.get<{ product_id: number }>("SELECT product_id FROM product_variants WHERE sku = ? COLLATE NOCASE AND (? IS NULL OR id <> ?)", [
        v.sku,
        v.id ?? null,
        v.id ?? null,
      ]);
      if (clash && clash.product_id !== id) throw new AdminError(`Variant SKU ${v.sku} is already used by another product.`, "variants");
    }

    const now = nowIso();
    const slug = input.slug || (await uniqueSlug(q, input.name, id));
    const values = {
      sku: input.sku,
      slug,
      name: input.name,
      brandId: await brandId(q, input.brand),
      categoryId: input.categoryId,
      subcategoryId: input.subcategoryId,
      shortDescription: input.shortDescription,
      description: input.description,
      highlights: JSON.stringify(input.highlights),
      specifications: JSON.stringify(input.specifications),
      tags: JSON.stringify(input.tags),
      variantLabel: input.variants.length ? input.variantLabel || "Option" : "",
      originalPrice: input.originalPrice,
      sellingPrice: input.sellingPrice,
      lowStock: input.lowStockThreshold,
      isActive: input.isActive ? 1 : 0,
      isFeatured: input.isFeatured ? 1 : 0,
      isNewArrival: input.isNewArrival ? 1 : 0,
      now,
    };

    let productId: number;
    let previousStock = 0;
    if (id) {
      const existing = await q.get<{ stock_quantity: number }>("SELECT stock_quantity FROM products WHERE id = ?", [id]);
      if (!existing) throw new AdminError("Product not found.");
      previousStock = existing.stock_quantity;
      await q.run(
        `UPDATE products SET sku = @sku, slug = @slug, name = @name, brand_id = @brandId, category_id = @categoryId, subcategory_id = @subcategoryId,
                short_description = @shortDescription, description = @description, highlights = @highlights, specifications = @specifications,
                tags = @tags, variant_label = @variantLabel, original_price = @originalPrice, selling_price = @sellingPrice,
                low_stock_threshold = @lowStock, is_active = @isActive, is_featured = @isFeatured, is_new_arrival = @isNewArrival, updated_at = @now
          WHERE id = @id`,
        { ...values, id },
      );
      productId = id;
    } else {
      productId = (
        await q.run(
          `INSERT INTO products (sku, slug, name, brand_id, category_id, subcategory_id, short_description, description, highlights, specifications, tags,
                                 variant_label, original_price, selling_price, stock_quantity, low_stock_threshold, is_active, is_featured, is_new_arrival,
                                 source, created_at, updated_at)
           VALUES (@sku, @slug, @name, @brandId, @categoryId, @subcategoryId, @shortDescription, @description, @highlights, @specifications, @tags,
                   @variantLabel, @originalPrice, @sellingPrice, 0, @lowStock, @isActive, @isFeatured, @isNewArrival, 'admin', @now, @now)`,
          values,
        )
      ).lastInsertRowid;
    }

    // Variants: update kept rows, insert new ones, delete removed ones.
    const existingVariants = await q.all<{ id: number; stock_quantity: number }>("SELECT id, stock_quantity FROM product_variants WHERE product_id = ?", [productId]);
    const keepIds = new Set(input.variants.filter((v) => v.id).map((v) => v.id!));
    for (const old of existingVariants) {
      if (!keepIds.has(old.id)) await deleteVariant(q, old.id);
    }
    for (const [i, v] of input.variants.entries()) {
      const old = v.id ? existingVariants.find((x) => x.id === v.id) : undefined;
      if (old) {
        await q.run("UPDATE product_variants SET sku = ?, name = ?, original_price = ?, selling_price = ?, stock_quantity = ?, sort_order = ? WHERE id = ? AND product_id = ?", [
          v.sku, v.name, v.originalPrice, v.sellingPrice, v.stock, i, old.id, productId,
        ]);
        if (v.stock !== old.stock_quantity) {
          await q.run(MOVE_SQL, [productId, old.id, v.stock - old.stock_quantity, "adjustment", "Stock edited in product form", v.stock, adminId]);
        }
      } else {
        const vid = (
          await q.run("INSERT INTO product_variants (product_id, sku, name, original_price, selling_price, stock_quantity, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)", [
            productId, v.sku, v.name, v.originalPrice, v.sellingPrice, v.stock, i,
          ])
        ).lastInsertRowid;
        if (v.stock > 0) await q.run(MOVE_SQL, [productId, vid, v.stock, id ? "adjustment" : "initial_stock", "Variant added", v.stock, adminId]);
      }
    }
    if (!input.variants.length) {
      await q.run("UPDATE products SET stock_quantity = ? WHERE id = ?", [input.stock, productId]);
      const delta = input.stock - (id ? previousStock : 0);
      if (delta !== 0) {
        await q.run(MOVE_SQL, [productId, null, delta, id ? "adjustment" : "initial_stock", id ? "Stock edited in product form" : "Opening stock", input.stock, adminId]);
      }
    }

    await q.run("DELETE FROM product_images WHERE product_id = ?", [productId]);
    for (const [i, img] of input.images.entries()) {
      await q.run("INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)", [productId, img.url, img.alt || input.name, i]);
    }

    await reindexProduct(q, productId);
    return productId;
  });
}

/**
 * Delete a product. Dependent rows are removed explicitly (the same result as the
 * schema's cascades) so the outcome doesn't depend on foreign-key enforcement.
 * Past orders keep their line items, detached from the product.
 */
export async function deleteProduct(id: number): Promise<void> {
  await db().batch([
    { sql: "DELETE FROM product_search WHERE rowid = ?", args: [id] },
    { sql: "UPDATE order_items SET product_id = NULL, variant_id = NULL WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM cart_items WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM wishlist_items WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM reviews WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM inventory_movements WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM product_images WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM product_variants WHERE product_id = ?", args: [id] },
    { sql: "DELETE FROM products WHERE id = ?", args: [id] },
  ]);
}

export async function setProductActive(id: number, active: boolean): Promise<void> {
  await db().run("UPDATE products SET is_active = ?, updated_at = ? WHERE id = ?", [active ? 1 : 0, nowIso(), id]);
}

export async function adjustStock(input: {
  productId: number;
  variantId: number | null;
  change: number;
  reason: "restock" | "adjustment" | "return";
  note: string;
  adminId: number;
}): Promise<number> {
  return db().tx(async (q) => {
    const table = input.variantId ? "product_variants" : "products";
    const target = input.variantId ?? input.productId;
    const row = await q.get<{ stock_quantity: number }>(`SELECT stock_quantity FROM ${table} WHERE id = ?`, [target]);
    if (!row) throw new AdminError("Item not found.");
    if (input.variantId) {
      const belongs = await q.get("SELECT 1 AS found FROM product_variants WHERE id = ? AND product_id = ?", [input.variantId, input.productId]);
      if (!belongs) throw new AdminError("That option doesn't belong to the product.");
    } else if (await q.get("SELECT 1 AS found FROM product_variants WHERE product_id = ? LIMIT 1", [input.productId])) {
      throw new AdminError("This product has options — adjust stock for a specific option.");
    }
    const next = row.stock_quantity + input.change;
    if (next < 0) throw new AdminError(`Stock can't go below zero (current stock is ${row.stock_quantity}).`);
    await q.run(`UPDATE ${table} SET stock_quantity = ? WHERE id = ?`, [next, target]);
    await q.run(MOVE_SQL, [input.productId, input.variantId, input.change, input.reason, input.note, next, input.adminId]);
    return next;
  });
}

export async function listInventoryMovements(limit = 60) {
  return db().all<Row & { product_name: string | null; product_slug: string | null; product_sku: string | null; variant_name: string | null; admin_name: string | null }>(
    `SELECT m.*, p.name AS product_name, p.slug AS product_slug, p.sku AS product_sku, v.name AS variant_name, u.name AS admin_name
       FROM inventory_movements m
       LEFT JOIN products p ON p.id = m.product_id
       LEFT JOIN product_variants v ON v.id = m.variant_id
       LEFT JOIN users u ON u.id = m.created_by
      ORDER BY m.created_at DESC, m.id DESC LIMIT ?`,
    [limit],
  );
}

export async function stockTargets(): Promise<Array<{ productId: number; variantId: number | null; label: string; stock: number }>> {
  const rows = await db().all<{ product_id: number; variant_id: number | null; name: string; sku: string; variant_name: string | null; stock: number }>(
    `SELECT p.id AS product_id, v.id AS variant_id, p.name, p.sku, v.name AS variant_name, COALESCE(v.stock_quantity, p.stock_quantity) AS stock
       FROM products p LEFT JOIN product_variants v ON v.product_id = p.id
      ORDER BY p.name, v.sort_order`,
  );
  return rows.map((r) => ({
    productId: r.product_id,
    variantId: r.variant_id,
    label: `${r.name}${r.variant_name ? ` — ${r.variant_name}` : ""} (${r.sku})`,
    stock: r.stock,
  }));
}

// ---------------------------------------------------------------- customers

export async function listCustomers() {
  return db().all<{
    id: number;
    name: string;
    email: string;
    phone: string;
    role: string;
    is_demo: number;
    created_at: string;
    orders: number;
    spent: number;
    city: string | null;
    last_order: string | null;
  }>(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_demo, u.created_at,
            (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders,
            (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.user_id = u.id AND o.status <> 'cancelled') AS spent,
            (SELECT city FROM addresses a WHERE a.user_id = u.id ORDER BY is_default DESC LIMIT 1) AS city,
            (SELECT MAX(placed_at) FROM orders o WHERE o.user_id = u.id) AS last_order
       FROM users u ORDER BY u.role DESC, u.created_at DESC`,
  );
}

// ---------------------------------------------------------------- uploads

const SIGNATURES: Array<{ ext: string; mime: string; test: (b: Buffer) => boolean }> = [
  { ext: "png", mime: "image/png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: "jpg", mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: "webp", mime: "image/webp", test: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
  { ext: "gif", mime: "image/gif", test: (b) => b.subarray(0, 4).toString("ascii") === "GIF8" },
  { ext: "avif", mime: "image/avif", test: (b) => b.subarray(4, 12).toString("ascii") === "ftypavif" },
];


/** Store an uploaded product image after checking its real file type. Returns its public URL. */
export async function storeUpload(file: File): Promise<string> {
  if (file.size === 0) throw new AdminError("The uploaded file is empty.", "uploads");
  if (file.size > MAX_UPLOAD_BYTES) throw new AdminError(`${file.name} is larger than ${MAX_UPLOAD_LABEL}.`, "uploads");
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = SIGNATURES.find((s) => s.test(bytes));
  if (!kind) throw new AdminError(`${file.name} isn't a PNG, JPEG, WebP, GIF or AVIF image.`, "uploads");
  const name = `${crypto.randomUUID()}.${kind.ext}`;
  if (uploadStorage() === "blob") {
    // Deployed: serverless disks are temporary, so images go to Vercel Blob (public URL).
    const blob = await put(`products/${name}`, bytes, { access: "public", contentType: kind.mime });
    return blob.url;
  }
  const dir = getUploadDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(/* turbopackIgnore: true */ dir, name), bytes);
  return `/media/uploads/${name}`;
}
