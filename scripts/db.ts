/**
 * Database CLI.
 *
 *   npm run db:seed            Seed catalogue + demo data (idempotent; safe to re-run)
 *   npm run db:seed:catalog    Seed catalogue only (allowed in production)
 *   npm run db:reset           Drop everything in the DEMO database and seed again
 *   npm run db:status          Show what is in the database
 *
 * Uses the local SQLite file by default, or the hosted database when
 * TURSO_DATABASE_URL / TURSO_AUTH_TOKEN are set (e.g. `tsx --env-file=.env.production.local`).
 */
import { getAppEnv, getDatabaseConfig } from "@/lib/env";
import { getMeta, migrate, openDatabase, type DB } from "@/lib/db";
import { runSeed, SeedRefusedError } from "@/lib/seed";

const [command = "seed", ...flags] = process.argv.slice(2);

/** Children before parents, so dropping works with foreign keys enforced. */
const TABLES = [
  "product_search",
  "order_status_history",
  "order_items",
  "orders",
  "inventory_movements",
  "reviews",
  "cart_items",
  "carts",
  "wishlist_items",
  "sessions",
  "addresses",
  "product_images",
  "product_variants",
  "products",
  "banners",
  "coupons",
  "subcategories",
  "categories",
  "brands",
  "users",
  "meta",
  "_migrations",
];

function describeDatabase(): string {
  const { url, remote } = getDatabaseConfig();
  return remote ? `hosted libSQL (${new URL(url).host})` : url.replace(/^file:/, "");
}

async function status(db: DB) {
  const count = async (sql: string) => Number((await db.get<{ n: number }>(sql))?.n ?? 0);
  const queries: Array<[string, string]> = [
    ["categories", "SELECT COUNT(*) n FROM categories"],
    ["subcategories", "SELECT COUNT(*) n FROM subcategories"],
    ["brands", "SELECT COUNT(*) n FROM brands"],
    ["products", "SELECT COUNT(*) n FROM products"],
    ["product variants", "SELECT COUNT(*) n FROM product_variants"],
    ["product images", "SELECT COUNT(*) n FROM product_images"],
    ["banners", "SELECT COUNT(*) n FROM banners"],
    ["users (demo)", "SELECT COUNT(*) n FROM users WHERE is_demo = 1"],
    ["users (real)", "SELECT COUNT(*) n FROM users WHERE is_demo = 0"],
    ["orders (demo)", "SELECT COUNT(*) n FROM orders WHERE is_demo = 1"],
    ["orders (real / test-mode)", "SELECT COUNT(*) n FROM orders WHERE is_demo = 0"],
    ["reviews (demo)", "SELECT COUNT(*) n FROM reviews WHERE is_demo = 1"],
    ["reviews (customer)", "SELECT COUNT(*) n FROM reviews WHERE is_demo = 0"],
    ["coupons", "SELECT COUNT(*) n FROM coupons"],
    ["inventory movements", "SELECT COUNT(*) n FROM inventory_movements"],
  ];
  const rows = await Promise.all(queries.map(async ([label, sql]) => [label, await count(sql)] as const));
  console.log(`Database: ${describeDatabase()}`);
  console.log(`Environment: ${await getMeta(db, "environment")} (APP_ENV=${getAppEnv()})`);
  console.log(`First seeded: ${(await getMeta(db, "seeded_at")) ?? "never"}`);
  for (const [label, n] of rows) console.log(`  ${label.padEnd(28)} ${n}`);
  const perCategory = await db.all<{ name: string; n: number }>(
    "SELECT c.name, COUNT(p.id) n FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.sort_order",
  );
  console.log("  products per category:", perCategory.map((r) => `${r.name} ${r.n}`).join(", "));
}

async function reset(db: DB) {
  if (getAppEnv() === "production" || (await getMeta(db, "environment")) === "production") {
    throw new SeedRefusedError("db:reset only works on demo databases. This database is marked as production.");
  }
  if (getDatabaseConfig().remote && !flags.includes("--yes")) {
    throw new SeedRefusedError("This is a hosted database: everything in it, including orders placed on the live demo, would be deleted. Re-run with --yes to confirm.");
  }
  const leftovers = await db.all<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'product_search_%'",
  );
  const names = [...TABLES, ...leftovers.map((t) => t.name).filter((n) => !TABLES.includes(n))];
  await db.batch(names.map((name) => ({ sql: `DROP TABLE IF EXISTS "${name}"` })));
  await migrate(db);
  console.log("Demo database cleared.");
}

async function main() {
  const db = await openDatabase();
  try {
    if (command === "status") return await status(db);
    if (command === "reset") await reset(db);
    if (command === "seed" || command === "reset") {
      const mode = flags.includes("--catalog-only") ? "catalog" : "full";
      const started = Date.now();
      const report = await runSeed(db, { mode });
      console.log(`Seeded (${mode}) in ${Date.now() - started} ms. Inserted this run:`);
      for (const [k, v] of Object.entries(report)) console.log(`  ${k.padEnd(20)} ${v}`);
      console.log("");
      await status(db);
      return;
    }
    console.error(`Unknown command "${command}". Use seed | reset | status.`);
    process.exitCode = 1;
  } catch (err) {
    if (err instanceof SeedRefusedError) {
      console.error(`✖ ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
