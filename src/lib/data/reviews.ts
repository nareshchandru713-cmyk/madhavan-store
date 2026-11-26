import { db } from "@/lib/server-db";

export type Review = {
  id: number;
  productId: number;
  userId: number | null;
  displayName: string;
  rating: number;
  title: string;
  body: string;
  isDemo: boolean;
  isVerifiedPurchase: boolean;
  status: "published" | "hidden";
  createdAt: string;
};

type Row = Record<string, unknown>;

const map = (r: Row): Review => ({
  id: Number(r.id),
  productId: Number(r.product_id),
  userId: r.user_id == null ? null : Number(r.user_id),
  displayName: String(r.display_name),
  rating: Number(r.rating),
  title: String(r.title ?? ""),
  body: String(r.body ?? ""),
  isDemo: Boolean(r.is_demo),
  isVerifiedPurchase: Boolean(r.is_verified_purchase),
  status: r.status as Review["status"],
  createdAt: String(r.created_at),
});

export type ReviewSort = "recent" | "highest" | "lowest";

export async function getReviews(productId: number, sort: ReviewSort = "recent", limit = 20): Promise<Review[]> {
  const order = sort === "highest" ? "rating DESC, created_at DESC" : sort === "lowest" ? "rating ASC, created_at DESC" : "is_demo ASC, created_at DESC";
  const rows = await db().all<Row>(`SELECT * FROM reviews WHERE product_id = ? AND status = 'published' ORDER BY ${order} LIMIT ?`, [productId, limit]);
  return rows.map(map);
}

export async function ratingBreakdown(productId: number): Promise<Record<1 | 2 | 3 | 4 | 5, number>> {
  const rows = await db().all<{ rating: 1 | 2 | 3 | 4 | 5; n: number }>(
    "SELECT rating, COUNT(*) AS n FROM reviews WHERE product_id = ? AND status = 'published' GROUP BY rating",
    [productId],
  );
  const out = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of rows) out[r.rating] = r.n;
  return out;
}

export async function getUserReview(productId: number, userId: number): Promise<Review | null> {
  const row = await db().get<Row>("SELECT * FROM reviews WHERE product_id = ? AND user_id = ?", [productId, userId]);
  return row ? map(row) : null;
}

/** Real purchase check: a delivered, non-demo order containing the product. */
export async function hasDeliveredPurchase(userId: number, productId: number): Promise<boolean> {
  const row = await db().get(
    `SELECT 1 AS found FROM orders o JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered' AND o.is_demo = 0 LIMIT 1`,
    [userId, productId],
  );
  return Boolean(row);
}

export async function upsertReview(input: { productId: number; userId: number; displayName: string; rating: number; title: string; body: string }): Promise<void> {
  const verified = (await hasDeliveredPurchase(input.userId, input.productId)) ? 1 : 0;
  await db().run(
    `INSERT INTO reviews (product_id, user_id, display_name, rating, title, body, is_demo, is_verified_purchase, status)
      VALUES (@productId, @userId, @displayName, @rating, @title, @body, 0, @verified, 'published')
      ON CONFLICT(user_id, product_id) WHERE user_id IS NOT NULL
      DO UPDATE SET rating = excluded.rating, title = excluded.title, body = excluded.body, display_name = excluded.display_name,
                    is_verified_purchase = excluded.is_verified_purchase, created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
    { ...input, verified },
  );
}

export type AdminReviewFilter = { kind?: "all" | "demo" | "customer"; status?: "all" | "published" | "hidden"; q?: string; page?: number };

export async function listReviewsAdmin(filter: AdminReviewFilter) {
  const clauses: string[] = [];
  const params: Record<string, string | number> = {};
  if (filter.kind === "demo") clauses.push("r.is_demo = 1");
  if (filter.kind === "customer") clauses.push("r.is_demo = 0");
  if (filter.status && filter.status !== "all") {
    clauses.push("r.status = @status");
    params.status = filter.status;
  }
  if (filter.q?.trim()) {
    clauses.push("(p.name LIKE @q OR r.title LIKE @q OR r.body LIKE @q OR r.display_name LIKE @q)");
    params.q = `%${filter.q.trim()}%`;
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const perPage = 30;
  const total = (await db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM reviews r JOIN products p ON p.id = r.product_id ${where}`, params))?.n ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, filter.page ?? 1), pageCount);
  const rows = await db().all<Row>(
    `SELECT r.*, p.name AS product_name, p.slug AS product_slug
       FROM reviews r JOIN products p ON p.id = r.product_id ${where}
      ORDER BY r.is_demo ASC, r.created_at DESC LIMIT @limit OFFSET @offset`,
    { ...params, limit: perPage, offset: (page - 1) * perPage },
  );
  return {
    reviews: rows.map((r) => ({ ...map(r), productName: String(r.product_name), productSlug: String(r.product_slug) })),
    total,
    page,
    pageCount,
  };
}
