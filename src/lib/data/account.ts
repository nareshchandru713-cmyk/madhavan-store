import { db } from "@/lib/server-db";
import { CARD_SELECT, mapCard } from "./catalog";
import type { ProductCardData } from "./types";

export type Address = {
  id: number;
  userId: number;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  isDemo: boolean;
};

type Row = Record<string, unknown>;

const mapAddress = (r: Row): Address => ({
  id: Number(r.id),
  userId: Number(r.user_id),
  label: String(r.label),
  fullName: String(r.full_name),
  phone: String(r.phone),
  line1: String(r.line1),
  line2: String(r.line2 ?? ""),
  landmark: String(r.landmark ?? ""),
  city: String(r.city),
  state: String(r.state),
  pincode: String(r.pincode),
  isDefault: Boolean(r.is_default),
  isDemo: Boolean(r.is_demo),
});

export async function listAddresses(userId: number): Promise<Address[]> {
  return (await db().all<Row>("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id", [userId])).map(mapAddress);
}

export async function getAddress(userId: number, id: number): Promise<Address | null> {
  const row = await db().get<Row>("SELECT * FROM addresses WHERE user_id = ? AND id = ?", [userId, id]);
  return row ? mapAddress(row) : null;
}

export type AddressInput = Omit<Address, "id" | "userId" | "isDemo">;

export async function createAddress(userId: number, input: AddressInput): Promise<number> {
  return db().tx(async (q) => {
    const hasAny = await q.get("SELECT 1 AS found FROM addresses WHERE user_id = ? LIMIT 1", [userId]);
    const makeDefault = input.isDefault || !hasAny;
    if (makeDefault) await q.run("UPDATE addresses SET is_default = 0 WHERE user_id = ?", [userId]);
    const { lastInsertRowid } = await q.run(
      `INSERT INTO addresses (user_id, label, full_name, phone, line1, line2, landmark, city, state, pincode, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, input.label, input.fullName, input.phone, input.line1, input.line2, input.landmark, input.city, input.state, input.pincode, makeDefault ? 1 : 0],
    );
    return lastInsertRowid;
  });
}

export async function deleteAddress(userId: number, id: number): Promise<void> {
  await db().tx(async (q) => {
    const row = await q.get<{ is_default: number }>("SELECT is_default FROM addresses WHERE user_id = ? AND id = ?", [userId, id]);
    if (!row) return;
    await q.run("DELETE FROM addresses WHERE user_id = ? AND id = ?", [userId, id]);
    if (row.is_default) {
      await q.run("UPDATE addresses SET is_default = 1 WHERE id = (SELECT id FROM addresses WHERE user_id = ? ORDER BY id LIMIT 1)", [userId]);
    }
  });
}

export async function setDefaultAddress(userId: number, id: number): Promise<void> {
  // One statement: does nothing unless the address belongs to the user.
  await db().run(
    "UPDATE addresses SET is_default = (id = ?) WHERE user_id = ? AND EXISTS (SELECT 1 FROM addresses WHERE user_id = ? AND id = ?)",
    [id, userId, userId, id],
  );
}

export async function getWishlistIds(userId: number | null | undefined): Promise<Set<number>> {
  if (!userId) return new Set();
  const rows = await db().all<{ product_id: number }>("SELECT product_id FROM wishlist_items WHERE user_id = ?", [userId]);
  return new Set(rows.map((r) => Number(r.product_id)));
}

export async function getWishlist(userId: number): Promise<ProductCardData[]> {
  const rows = await db().all<Row>(`${CARD_SELECT} JOIN wishlist_items w ON w.product_id = p.id AND w.user_id = ? ORDER BY w.created_at DESC`, [userId]);
  return rows.map(mapCard);
}

/** Add or remove a product from the wishlist. Returns true when it is now saved. */
export async function toggleWishlistItem(userId: number, productId: number): Promise<boolean> {
  const removed = await db().run("DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?", [userId, productId]);
  if (removed.changes > 0) return false;
  await db().run("INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)", [userId, productId]);
  return true;
}

export async function getWishlistCount(userId: number | null | undefined): Promise<number> {
  if (!userId) return 0;
  return Number((await db().get<{ n: number }>("SELECT COUNT(*) AS n FROM wishlist_items WHERE user_id = ?", [userId]))?.n ?? 0);
}
