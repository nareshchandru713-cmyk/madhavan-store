import type { Queryable, Statement } from "@/lib/db";

/** Full-text index source: name, brand, category, subcategory, tags + SKU, description. */
const SOURCE = `
  SELECT p.id, p.name, b.name, c.name, s.name,
         COALESCE((SELECT group_concat(value, ' ') FROM json_each(p.tags)), '') || ' ' || p.sku,
         p.short_description || ' ' || p.description
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    JOIN categories c ON c.id = p.category_id
    JOIN subcategories s ON s.id = p.subcategory_id`;

const INSERT = `INSERT INTO product_search (rowid, name, brand, category, subcategory, tags, description) ${SOURCE}`;

/** Refresh the full-text index entry for one product (call after create/update). */
export async function reindexProduct(q: Queryable, productId: number): Promise<void> {
  await q.run("DELETE FROM product_search WHERE rowid = ?", [productId]);
  await q.run(`${INSERT} WHERE p.id = ?`, [productId]);
}

/** Statements that rebuild the whole index (run them in one batch). */
export const REBUILD_SEARCH_INDEX: Statement[] = [{ sql: "DELETE FROM product_search" }, { sql: INSERT, kind: "searchIndexed" }];
