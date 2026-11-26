/**
 * Repeatable, idempotent database seeding (works on a local file or Turso).
 *
 * - Catalogue (categories, subcategories, brands, products, variants, images,
 *   initial inventory, banners) is keyed by slug / SKU and inserted only when
 *   missing, so admin edits are never overwritten and nothing is duplicated.
 * - Demo data (customers, addresses, coupons, orders, reviews, carts,
 *   wishlists) is flagged is_demo = 1 and is refused for production databases.
 * - Statements reference each other by natural keys (SKU, email, order number)
 *   and run in atomic batches, so seeding a hosted database takes a few round trips.
 */
import { CATALOG, CATEGORIES, BRANDS, slugify, productSlug, validateCatalog } from "@/data/catalog";
import { activeBannerDefs } from "@/data/banners";
import { imagesForSku, loadImageMap } from "@/data/product-images";
import { bannerImagePath, categoryImagePath } from "@/lib/images";
import { getAppEnv, isDemoEnv } from "@/lib/env";
import { type DB, type Statement, getMeta, setMeta } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { computeTotals, evaluateCoupon, type CouponRule, type PricingLine } from "@/lib/pricing";
import { REBUILD_SEARCH_INDEX } from "@/lib/search-index";
import {
  DEMO_ADMIN, DEMO_CARTS, DEMO_CUSTOMERS, DEMO_ORDERS, DEMO_RESTOCKS, DEMO_WISHLISTS,
  demoAdminPassword, demoCoupons, demoCustomerPassword,
} from "./demo-data";
import { demoReviewsFor } from "./reviews";

export type SeedMode = "full" | "catalog";
export type SeedReport = Record<string, number>;

export class SeedRefusedError extends Error {}

const DAY = 86_400_000;
const CHUNK = 150;
const paise = (rupees: number) => Math.round(rupees * 100);

const PRODUCT_ID = "(SELECT id FROM products WHERE sku = ?)";
const VARIANT_ID = "(SELECT id FROM product_variants WHERE sku = ?)";
const USER_ID = "(SELECT id FROM users WHERE email = ?)";

async function runBatches(db: DB, statements: Statement[], report: SeedReport): Promise<void> {
  for (let i = 0; i < statements.length; i += CHUNK) {
    const chunk = statements.slice(i, i + CHUNK);
    const affected = await db.batch(chunk);
    chunk.forEach((s, j) => {
      if (s.kind) report[s.kind] = (report[s.kind] ?? 0) + affected[j];
    });
  }
}

export async function runSeed(db: DB, opts: { mode?: SeedMode; now?: Date; log?: (msg: string) => void } = {}): Promise<SeedReport> {
  const mode = opts.mode ?? "full";
  const now = opts.now ?? new Date();
  const log = opts.log ?? (() => {});
  const dbEnv = await getMeta(db, "environment");

  if (mode === "full" && (getAppEnv() === "production" || dbEnv === "production")) {
    throw new SeedRefusedError(
      "Refusing to insert demo customers, orders and reviews into a production database. Use `npm run db:seed:catalog` for catalogue-only seeding.",
    );
  }
  validateCatalog();
  const imageMap = loadImageMap();
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY).toISOString();
  const report: SeedReport = {};

  // ---------------------------------------------------------------- catalogue
  const catalog: Statement[] = [];
  CATEGORIES.forEach((c, i) =>
    catalog.push({
      kind: "categories",
      sql: "INSERT INTO categories (slug, name, tagline, description, image, accent, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(slug) DO NOTHING",
      args: [c.slug, c.name, c.tagline, c.description, categoryImagePath(c.slug), c.accent, i],
    }),
  );
  for (const c of CATEGORIES) {
    c.subcategories.forEach((s, i) =>
      catalog.push({
        kind: "subcategories",
        sql: "INSERT INTO subcategories (category_id, slug, name, sort_order) VALUES ((SELECT id FROM categories WHERE slug = ?), ?, ?, ?) ON CONFLICT(category_id, slug) DO NOTHING",
        args: [c.slug, s.slug, s.name, i],
      }),
    );
  }
  for (const b of BRANDS) {
    catalog.push({ kind: "brands", sql: "INSERT INTO brands (slug, name, description) VALUES (?, ?, ?) ON CONFLICT(slug) DO NOTHING", args: [slugify(b.name), b.name, b.description] });
  }

  // Opening stock + restocks − demo sales = current stock, so the movement log reconciles.
  const demoSold = new Map<string, number>();
  if (mode === "full") {
    for (const o of DEMO_ORDERS) {
      if (o.status === "cancelled") continue;
      for (const [sku, qty, suffix] of o.items) {
        const key = suffix ? `${sku}-${suffix}` : sku;
        demoSold.set(key, (demoSold.get(key) ?? 0) + qty);
      }
    }
  }
  const restocks = new Map(mode === "full" ? DEMO_RESTOCKS.map(([sku, qty, days]) => [sku, { qty, days }]) : []);
  const existingSkus = new Set((await db.all<{ sku: string }>("SELECT sku FROM products")).map((r) => r.sku));

  CATALOG.forEach((p, index) => {
    if (existingSkus.has(p.sku)) {
      report.productsExisting = (report.productsExisting ?? 0) + 1;
      return;
    }
    const createdAt = at(p.newArrival ? 3 + (index % 9) : 40 + ((index * 37) % 150));
    catalog.push({
      kind: "productsInserted",
      sql: `INSERT INTO products (sku, slug, name, brand_id, category_id, subcategory_id, short_description, description, highlights, specifications, tags,
                                  variant_label, original_price, selling_price, stock_quantity, low_stock_threshold, is_active, is_featured, is_new_arrival,
                                  source, created_at, updated_at)
            VALUES (?, ?, ?, (SELECT id FROM brands WHERE slug = ?), (SELECT id FROM categories WHERE slug = ?),
                    (SELECT s.id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.slug = ? AND s.slug = ?),
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'seed', ?, ?)
            ON CONFLICT DO NOTHING`,
      args: [
        p.sku, productSlug(p), p.name, slugify(p.brand), p.category, p.category, p.subcategory,
        p.shortDescription, p.description, JSON.stringify(p.highlights), JSON.stringify(p.specs.map(([label, value]) => ({ label, value }))), JSON.stringify(p.tags),
        p.variants?.length ? p.variantLabel ?? "Option" : "", paise(p.mrp), paise(p.price), p.variants?.length ? 0 : p.stock ?? 0,
        p.lowStockThreshold ?? (p.category === "groceries" ? 20 : 10), p.featured ? 1 : 0, p.newArrival ? 1 : 0, createdAt, createdAt,
      ],
    });
    imagesForSku(imageMap, p.sku, p.name).forEach((img, i) =>
      catalog.push({
        kind: "images",
        sql: `INSERT INTO product_images (product_id, url, alt, sort_order)
              SELECT p.id, ?, ?, ? FROM products p
               WHERE p.sku = ? AND NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = p.id AND i.url = ?)`,
        args: [img.src, img.alt, i, p.sku, img.src],
      }),
    );
    const movement = (variantSku: string | null, key: string, finalStock: number) => {
      const sold = demoSold.get(key) ?? 0;
      const restock = variantSku == null ? restocks.get(key) : undefined;
      const opening = Math.max(0, finalStock + sold - (restock?.qty ?? 0));
      catalog.push({
        kind: "inventoryMovements",
        sql: `INSERT INTO inventory_movements (product_id, variant_id, change, reason, reference, note, balance_after, is_demo, seed_key, created_at)
              VALUES (${PRODUCT_ID}, ${VARIANT_ID}, ?, 'initial_stock', '', 'Opening stock', ?, ?, ?, ?) ON CONFLICT(seed_key) DO NOTHING`,
        args: [p.sku, variantSku, opening, opening, mode === "full" ? 1 : 0, `init:${key}`, createdAt],
      });
      if (restock) {
        catalog.push({
          kind: "inventoryMovements",
          sql: `INSERT INTO inventory_movements (product_id, variant_id, change, reason, reference, note, balance_after, is_demo, seed_key, created_at)
                VALUES (${PRODUCT_ID}, NULL, ?, 'restock', 'PO-DEMO', 'Supplier restock (demo record)', NULL, 1, ?, ?) ON CONFLICT(seed_key) DO NOTHING`,
          args: [p.sku, restock.qty, `restock:${key}`, at(restock.days)],
        });
      }
    };
    if (p.variants?.length) {
      p.variants.forEach((v, i) => {
        const vSku = `${p.sku}-${v.suffix}`;
        catalog.push({
          kind: "variants",
          sql: `INSERT INTO product_variants (product_id, sku, name, original_price, selling_price, stock_quantity, sort_order)
                VALUES (${PRODUCT_ID}, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
          args: [p.sku, vSku, v.name, v.mrp != null ? paise(v.mrp) : null, v.price != null ? paise(v.price) : null, v.stock, i],
        });
        movement(vSku, vSku, v.stock);
      });
    } else {
      movement(null, p.sku, p.stock ?? 0);
    }
  });

  for (const b of activeBannerDefs(now)) {
    catalog.push({
      kind: "banners",
      sql: `INSERT INTO banners (slug, placement, category_slug, eyebrow, title, subtitle, cta_label, cta_href, image, theme, sort_order, is_active, starts_at, ends_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?) ON CONFLICT(slug) DO NOTHING`,
      args: [
        b.slug, b.placement, b.categorySlug ?? null, b.eyebrow, b.title, b.subtitle, b.ctaLabel, b.ctaHref, bannerImagePath(b.slug), b.theme, b.sortOrder,
        b.startsAt?.toISOString() ?? null, b.endsAt?.toISOString() ?? null,
      ],
    });
  }
  await runBatches(db, catalog, report);

  if (mode === "full") await seedDemoData(db, now, at, report);

  await runBatches(db, REBUILD_SEARCH_INDEX, report);
  if (!(await getMeta(db, "seeded_at"))) await setMeta(db, "seeded_at", now.toISOString());
  await setMeta(db, "last_seed_at", now.toISOString());
  await setMeta(db, "last_seed_mode", mode);

  log(`Seed (${mode}) complete: ${JSON.stringify(report)}`);
  return report;
}

async function seedDemoData(db: DB, now: Date, at: (days: number) => string, report: SeedReport): Promise<void> {
  // ---------------------------------------------------------------- users, addresses, coupons
  const people: Statement[] = [];
  const existingEmails = new Set((await db.all<{ email: string }>("SELECT lower(email) AS email FROM users")).map((r) => r.email));
  const insertUser = `INSERT INTO users (email, name, phone, password_hash, role, is_demo, created_at) VALUES (?, ?, ?, ?, ?, 1, ?) ON CONFLICT(email) DO NOTHING`;
  if (!existingEmails.has(DEMO_ADMIN.email)) {
    people.push({ kind: "users", sql: insertUser, args: [DEMO_ADMIN.email, DEMO_ADMIN.name, DEMO_ADMIN.phone, hashPassword(demoAdminPassword()), "admin", at(200)] });
  }
  const customerPassword = demoCustomerPassword();
  DEMO_CUSTOMERS.forEach((cust, i) => {
    if (existingEmails.has(cust.email)) return;
    people.push({ kind: "users", sql: insertUser, args: [cust.email, cust.name, cust.phone, hashPassword(customerPassword), "customer", at(150 - i * 9)] });
    cust.addresses.forEach((a, ai) =>
      people.push({
        kind: "addresses",
        sql: `INSERT INTO addresses (user_id, label, full_name, phone, line1, line2, landmark, city, state, pincode, is_default, is_demo)
              SELECT u.id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1 FROM users u
               WHERE u.email = ? AND NOT EXISTS (SELECT 1 FROM addresses a WHERE a.user_id = u.id AND a.line1 = ?)`,
        args: [a.label, cust.name, cust.phone, a.line1, a.line2, a.landmark, a.city, a.state, a.pincode, ai === 0 ? 1 : 0, cust.email, a.line1],
      }),
    );
  });
  for (const c of demoCoupons(now)) {
    people.push({
      kind: "coupons",
      sql: `INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_value, max_discount, category_id, first_order_only,
                                 starts_at, ends_at, usage_limit, used_count, is_active, is_demo)
            VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT id FROM categories WHERE slug = ?), ?, ?, ?, ?, 0, 1, 1) ON CONFLICT(code) DO NOTHING`,
      args: [
        c.code, c.title, c.description, c.type, c.type === "flat" ? paise(c.value) : c.value, paise(c.minOrder), c.maxDiscount != null ? paise(c.maxDiscount) : null,
        c.category, c.firstOrderOnly ? 1 : 0, c.startsAt?.toISOString() ?? null, c.endsAt?.toISOString() ?? null, c.usageLimit,
      ],
    });
  }
  await runBatches(db, people, report);

  // ---------------------------------------------------------------- orders (priced from the current catalogue)
  type ProductRow = { id: number; sku: string; name: string; category_id: number; original_price: number; selling_price: number; image: string | null };
  type VariantRow = { sku: string; name: string; original_price: number | null; selling_price: number | null };
  const products = new Map(
    (await db.all<ProductRow>(`
      SELECT p.id, p.sku, p.name, p.category_id, p.original_price, p.selling_price,
             (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image
        FROM products p`)).map((r) => [r.sku, r]),
  );
  const variants = new Map((await db.all<VariantRow>("SELECT sku, name, original_price, selling_price FROM product_variants")).map((r) => [r.sku, r]));
  const coupons = new Map(
    (await db.all<Record<string, unknown>>("SELECT c.*, cat.name AS category_name FROM coupons c LEFT JOIN categories cat ON cat.id = c.category_id")).map((r) => [
      String(r.code).toUpperCase(),
      r,
    ]),
  );
  const existingOrders = new Set((await db.all<{ order_number: string }>("SELECT order_number FROM orders")).map((r) => r.order_number));

  const timeline: Record<string, Array<[string, number, string]>> = {
    confirmed: [["confirmed", 0.01, "Order confirmed"]],
    processing: [["confirmed", 0.01, "Order confirmed"], ["processing", 0.6, "Packed at the Bengaluru fulfilment centre"]],
    shipped: [["confirmed", 0.01, "Order confirmed"], ["processing", 0.6, "Packed at the fulfilment centre"], ["shipped", 1.4, "Handed over to courier partner"]],
    delivered: [
      ["confirmed", 0.01, "Order confirmed"], ["processing", 0.6, "Packed at the fulfilment centre"], ["shipped", 1.4, "Handed over to courier partner"], ["delivered", 4, "Delivered"],
    ],
    cancelled: [["confirmed", 0.01, "Order confirmed"], ["cancelled", 0.3, "Cancelled at the customer's request"]],
  };

  const orders: Statement[] = [];
  for (const spec of DEMO_ORDERS) {
    if (existingOrders.has(spec.number)) continue;
    const customer = DEMO_CUSTOMERS.find((c) => c.key === spec.customer);
    if (!customer) continue;
    const address = customer.addresses[0];
    const lines: Array<PricingLine & { product: ProductRow; variant: VariantRow | null; sku: string }> = [];
    for (const [sku, qty, suffix] of spec.items) {
      const product = products.get(sku);
      if (!product) continue;
      const variant = suffix ? (variants.get(`${sku}-${suffix}`) ?? null) : null;
      if (suffix && !variant) continue;
      lines.push({
        product,
        variant,
        sku: variant?.sku ?? product.sku,
        categoryId: product.category_id,
        unitMrp: variant?.selling_price != null ? Number(variant.original_price) : product.original_price,
        unitPrice: variant?.selling_price != null ? Number(variant.selling_price) : product.selling_price,
        quantity: qty,
      });
    }
    if (!lines.length) continue;

    let couponDiscount = 0;
    let couponCode: string | null = null;
    const row = spec.coupon ? coupons.get(spec.coupon) : undefined;
    if (row) {
      const rule: CouponRule = {
        code: String(row.code),
        title: String(row.title),
        discountType: row.discount_type as "percent" | "flat",
        discountValue: Number(row.discount_value),
        minOrderValue: Number(row.min_order_value),
        maxDiscount: row.max_discount == null ? null : Number(row.max_discount),
        categoryId: row.category_id == null ? null : Number(row.category_id),
        categoryName: (row.category_name as string) ?? null,
        firstOrderOnly: false,
        startsAt: null,
        endsAt: null,
        usageLimit: null,
        usedCount: 0,
        isActive: true,
      };
      const result = evaluateCoupon(rule, lines, { now, hasPreviousOrders: false });
      if (result.ok) {
        couponDiscount = result.discount;
        couponCode = result.code;
      }
    }
    const totals = computeTotals(lines, couponDiscount);
    const placedAt = at(spec.daysAgo);
    const steps = timeline[spec.status];
    const lastStepAt = at(Math.max(0, spec.daysAgo - steps[steps.length - 1][1]));

    orders.push({
      kind: "orders",
      sql: `INSERT INTO orders (order_number, user_id, customer_name, customer_email, customer_phone, ship_name, ship_phone, ship_line1, ship_line2, ship_landmark,
                                ship_city, ship_state, ship_pincode, status, payment_method, payment_status, mrp_total, items_subtotal, product_discount,
                                coupon_code, coupon_discount, shipping_fee, total, item_count, is_demo, is_test_mode, notes, placed_at, updated_at)
            VALUES (?, ${USER_ID}, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'demo', 'not_applicable', ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)
            ON CONFLICT(order_number) DO NOTHING`,
      args: [
        spec.number, customer.email, customer.name, customer.email, customer.phone, customer.name, customer.phone, address.line1, address.line2, address.landmark,
        address.city, address.state, address.pincode, spec.status, totals.mrpTotal, totals.itemsSubtotal, totals.productDiscount, couponCode, totals.couponDiscount,
        totals.shippingFee, totals.total, totals.itemCount, "Demonstration order created by the seed script. No payment was taken and nothing was shipped.", placedAt,
        lastStepAt,
      ],
    });
    for (const line of lines) {
      orders.push({
        sql: `INSERT INTO order_items (order_id, product_id, variant_id, sku, product_name, variant_name, image_url, category_id, unit_mrp, unit_price, quantity, line_total)
              SELECT o.id, ${PRODUCT_ID}, ${VARIANT_ID}, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM orders o
               WHERE o.order_number = ? AND NOT EXISTS (SELECT 1 FROM order_items x WHERE x.order_id = o.id AND x.sku = ?)`,
        args: [
          line.product.sku, line.variant?.sku ?? null, line.sku, line.product.name, line.variant?.name ?? null, line.product.image ?? "", line.categoryId,
          line.unitMrp, line.unitPrice, line.quantity, line.unitPrice * line.quantity, spec.number, line.sku,
        ],
      });
      const move = (change: number, reason: string, note: string, key: string, when: string) =>
        orders.push({
          sql: `INSERT INTO inventory_movements (product_id, variant_id, change, reason, reference, note, balance_after, is_demo, seed_key, created_at)
                VALUES (${PRODUCT_ID}, ${VARIANT_ID}, ?, ?, ?, ?, NULL, 1, ?, ?) ON CONFLICT(seed_key) DO NOTHING`,
          args: [line.product.sku, line.variant?.sku ?? null, change, reason, spec.number, note, key, when],
        });
      move(-line.quantity, "sale", "Demo order", `sale:${spec.number}:${line.sku}`, placedAt);
      if (spec.status === "cancelled") {
        move(line.quantity, "cancellation", "Stock returned after cancellation", `cancel:${spec.number}:${line.sku}`, at(Math.max(0, spec.daysAgo - 0.3)));
      }
    }
    const history: Array<[string, string, string]> = [["placed", "Order placed (demo)", placedAt], ...steps.map(([s, offset, note]) => [s, note, at(Math.max(0, spec.daysAgo - offset))] as [string, string, string])];
    for (const [status, note, when] of history) {
      orders.push({
        sql: `INSERT INTO order_status_history (order_id, status, note, created_at)
              SELECT o.id, ?, ?, ? FROM orders o
               WHERE o.order_number = ? AND NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_id = o.id AND h.status = ?)`,
        args: [status, note, when, spec.number, status],
      });
    }
  }
  // Coupon usage = orders that used the code and weren't cancelled (idempotent, includes real orders).
  orders.push({ sql: "UPDATE coupons SET used_count = (SELECT COUNT(*) FROM orders o WHERE o.coupon_code = coupons.code COLLATE NOCASE AND o.status <> 'cancelled')" });

  // ---------------------------------------------------------------- reviews
  for (const p of CATALOG) {
    for (const r of demoReviewsFor(p)) {
      orders.push({
        kind: "reviews",
        sql: `INSERT INTO reviews (product_id, user_id, display_name, rating, title, body, is_demo, is_verified_purchase, status, seed_key, created_at)
              SELECT p.id, NULL, ?, ?, ?, ?, 1, 0, 'published', ?, ? FROM products p WHERE p.sku = ?
              ON CONFLICT(seed_key) DO NOTHING`,
        args: [r.displayName, r.rating, r.title, r.body, r.seedKey, at(r.daysAgo), p.sku],
      });
    }
  }

  // ---------------------------------------------------------------- carts & wishlists
  const usersWithCarts = new Set(
    (await db.all<{ email: string }>("SELECT lower(u.email) AS email FROM carts c JOIN users u ON u.id = c.user_id")).map((r) => r.email),
  );
  for (const [key, items] of Object.entries(DEMO_CARTS)) {
    const customer = DEMO_CUSTOMERS.find((c) => c.key === key);
    if (!customer || usersWithCarts.has(customer.email)) continue;
    orders.push({
      kind: "carts",
      sql: "INSERT INTO carts (user_id, is_demo, created_at, updated_at) SELECT id, 1, ?, ? FROM users WHERE email = ? ON CONFLICT DO NOTHING",
      args: [at(2), at(1), customer.email],
    });
    for (const [sku, qty, suffix] of items) {
      orders.push({
        kind: "cartItems",
        sql: `INSERT OR IGNORE INTO cart_items (cart_id, product_id, variant_id, quantity, added_at)
              SELECT c.id, p.id, ${VARIANT_ID}, ?, ? FROM carts c JOIN users u ON u.id = c.user_id JOIN products p ON p.sku = ? WHERE u.email = ?`,
        args: [suffix ? `${sku}-${suffix}` : null, qty, at(1), sku, customer.email],
      });
    }
  }
  for (const [key, skus] of Object.entries(DEMO_WISHLISTS)) {
    const customer = DEMO_CUSTOMERS.find((c) => c.key === key);
    if (!customer) continue;
    skus.forEach((sku, i) =>
      orders.push({
        kind: "wishlistItems",
        sql: "INSERT OR IGNORE INTO wishlist_items (user_id, product_id, is_demo, created_at) SELECT u.id, p.id, 1, ? FROM users u JOIN products p ON p.sku = ? WHERE u.email = ?",
        args: [at(10 + i), sku, customer.email],
      }),
    );
  }
  await runBatches(db, orders, report);
}

/** First-run bootstrap used by the Next.js server: seed an empty demo database once. */
export async function ensureSeeded(db: DB): Promise<void> {
  if (!isDemoEnv() || process.env.AUTO_SEED === "false") return;
  if (await getMeta(db, "seeded_at")) return;
  const count = (await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM products"))?.n ?? 0;
  if (count > 0) return;
  await runSeed(db, { mode: "full", log: (m) => console.log(`[madhavan] ${m}`) });
}
