"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server-db";
import { requireAdmin } from "@/lib/auth/session";
import { parseRupeesToPaise } from "@/lib/money";
import { AdminError, adjustStock, deleteProduct, saveProduct, setProductActive, storeUpload, type ProductInput } from "@/lib/data/admin";
import { OrderError, updateOrderStatus, type OrderStatus } from "@/lib/data/orders";
import type { ActionResult } from "@/lib/validation";

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

const imageUrl = z
  .string()
  .trim()
  .refine((u) => /^\/(images|media)\/[\w./-]+$/.test(u) || /^https:\/\/[^\s"'<>]+$/.test(u), "Image URLs must be site paths (/images/…, /media/…) or https:// links");

const productSchema = z
  .object({
    name: z.string().trim().min(3, "Enter a product name").max(160),
    slug: z
      .string()
      .trim()
      .max(100)
      .refine((s) => s === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s), "Use lowercase letters, numbers and dashes"),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{2,39}$/, "SKU: 3–40 letters, numbers or dashes"),
    brand: z.string().trim().min(2, "Enter a brand").max(60),
    categoryId: z.coerce.number().int().positive("Choose a category"),
    subcategoryId: z.coerce.number().int().positive("Choose a subcategory"),
    shortDescription: z.string().trim().min(10, "Add a one-line summary (10+ characters)").max(300),
    description: z.string().trim().min(20, "Add a description (20+ characters)").max(4000),
    highlights: z.array(z.string().max(160)).max(10, "Up to 10 highlights"),
    specifications: z.array(z.object({ label: z.string().min(1).max(60), value: z.string().min(1).max(300) })).max(30),
    tags: z.array(z.string().max(40)).max(20),
    originalPrice: z.number({ message: "Enter the MRP" }).int().positive("Enter the MRP"),
    sellingPrice: z.number({ message: "Enter the selling price" }).int().positive("Enter the selling price"),
    stock: z.number().int().min(0, "Stock can't be negative").max(1_000_000),
    lowStockThreshold: z.number().int().min(0).max(1000),
    variantLabel: z.string().trim().max(30),
    variants: z
      .array(
        z.object({
          id: z.number().int().positive().optional(),
          name: z.string().trim().min(1, "Every option needs a name").max(60),
          sku: z
            .string()
            .trim()
            .toUpperCase()
            .regex(/^[A-Z0-9][A-Z0-9-]{2,49}$/, "Option SKUs: letters, numbers or dashes"),
          originalPrice: z.number().int().positive().nullable(),
          sellingPrice: z.number().int().positive().nullable(),
          stock: z.number().int().min(0).max(1_000_000),
        }),
      )
      .max(30),
    images: z.array(z.object({ url: imageUrl, alt: z.string().trim().max(200) })).max(10, "Up to 10 images"),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    isNewArrival: z.boolean(),
  })
  .superRefine((p, ctx) => {
    if (p.sellingPrice > p.originalPrice) ctx.addIssue({ code: "custom", path: ["sellingPrice"], message: "Selling price can't be higher than the MRP" });
    const seen = new Set<string>();
    p.variants.forEach((v) => {
      if ((v.originalPrice == null) !== (v.sellingPrice == null)) ctx.addIssue({ code: "custom", path: ["variants"], message: `${v.name}: enter both MRP and price, or leave both empty` });
      if (v.originalPrice != null && v.sellingPrice != null && v.sellingPrice > v.originalPrice) {
        ctx.addIssue({ code: "custom", path: ["variants"], message: `${v.name}: price can't be higher than its MRP` });
      }
      if (seen.has(v.sku)) ctx.addIssue({ code: "custom", path: ["variants"], message: `Duplicate option SKU ${v.sku}` });
      seen.add(v.sku);
    });
  });

function parseVariants(raw: string) {
  try {
    const list = JSON.parse(raw || "[]") as Array<Record<string, string | number | undefined>>;
    return list.map((v) => ({
      id: v.id ? Number(v.id) : undefined,
      name: String(v.name ?? ""),
      sku: String(v.sku ?? ""),
      originalPrice: v.mrp === "" || v.mrp == null ? null : parseRupeesToPaise(String(v.mrp)) ?? -1,
      sellingPrice: v.price === "" || v.price == null ? null : parseRupeesToPaise(String(v.price)) ?? -1,
      stock: Number(v.stock ?? 0),
    }));
  } catch {
    return [];
  }
}

export async function saveProductAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = formData.get("id") ? Number(formData.get("id")) : undefined;

  let images: Array<{ url: string; alt: string }> = [];
  try {
    images = JSON.parse(String(formData.get("images") ?? "[]"));
  } catch {
    images = [];
  }
  try {
    for (const file of formData.getAll("uploads")) {
      if (file instanceof File && file.size > 0) images.push({ url: await storeUpload(file), alt: "" });
    }
  } catch (err) {
    if (err instanceof AdminError) return { ok: false, errors: { images: err.message }, message: err.message };
    throw err;
  }

  const raw = {
    name: formData.get("name"),
    slug: formData.get("slug") ?? "",
    sku: formData.get("sku"),
    brand: formData.get("brand"),
    categoryId: formData.get("categoryId"),
    subcategoryId: formData.get("subcategoryId"),
    shortDescription: formData.get("shortDescription"),
    description: formData.get("description"),
    highlights: lines(formData.get("highlights")),
    specifications: lines(formData.get("specifications")).map((l) => {
      const i = l.indexOf(":");
      return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : { label: l, value: "" };
    }),
    tags: String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
    originalPrice: parseRupeesToPaise(String(formData.get("mrp") ?? "")) ?? undefined,
    sellingPrice: parseRupeesToPaise(String(formData.get("price") ?? "")) ?? undefined,
    stock: Number(formData.get("stock") || 0),
    lowStockThreshold: Number(formData.get("lowStockThreshold") || 10),
    variantLabel: formData.get("variantLabel") ?? "",
    variants: parseVariants(String(formData.get("variants") ?? "[]")),
    images,
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    isNewArrival: formData.get("isNewArrival") === "on",
  };

  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.path[0] === "specifications" ? "Write each specification as “Label: Value” on its own line." : issue.message;
    }
    return { ok: false, errors, message: "Please fix the highlighted fields." };
  }
  if (parsed.data.variants.some((v) => (v.originalPrice ?? 0) < 0 || (v.sellingPrice ?? 0) < 0)) {
    return { ok: false, errors: { variants: "Option prices must be valid rupee amounts." }, message: "Please fix the highlighted fields." };
  }

  let productId: number;
  try {
    productId = await saveProduct(parsed.data as ProductInput, admin.id, id);
  } catch (err) {
    if (err instanceof AdminError) return { ok: false, errors: err.field ? { [err.field]: err.message } : undefined, message: err.message };
    throw err;
  }
  revalidatePath("/", "layout");
  redirect(`/admin/products/${productId}?saved=${id ? "updated" : "created"}`);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (id) await deleteProduct(id);
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}

export async function toggleProductActiveAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await setProductActive(Number(formData.get("id")), formData.get("active") === "1");
  refresh();
}

export async function adjustStockAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const target = String(formData.get("target") ?? "");
  const [productId, variantId] = target.split(":").map((v) => (v ? Number(v) : null));
  const change = Math.trunc(Number(formData.get("change")));
  const reason = formData.get("reason");
  if (!productId) return { ok: false, message: "Choose a product." };
  if (!Number.isFinite(change) || change === 0) return { ok: false, message: "Enter a non-zero quantity (use a minus sign to reduce stock)." };
  if (reason !== "restock" && reason !== "adjustment" && reason !== "return") return { ok: false, message: "Choose a reason." };
  try {
    const balance = await adjustStock({ productId, variantId: variantId ?? null, change, reason, note: String(formData.get("note") ?? "").slice(0, 200), adminId: admin.id });
    refresh();
    return { ok: true, message: `Stock updated — new balance ${balance}.` };
  } catch (err) {
    if (err instanceof AdminError) return { ok: false, message: err.message };
    throw err;
  }
}

export async function updateOrderStatusAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = Number(formData.get("orderId"));
  const status = String(formData.get("status") ?? "") as OrderStatus;
  try {
    await updateOrderStatus(id, status, admin.id, String(formData.get("note") ?? "").slice(0, 300));
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, message: err.message };
    throw err;
  }
  refresh();
  return { ok: true, message: "Order updated." };
}

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,20}$/, "Code: 3–20 letters or numbers"),
    title: z.string().trim().min(3, "Add a title").max(80),
    description: z.string().trim().max(300),
    discountType: z.enum(["percent", "flat"]),
    discountValue: z.number().int().positive("Enter a discount"),
    minOrderValue: z.number().int().min(0),
    maxDiscount: z.number().int().positive().nullable(),
    categoryId: z.number().int().positive().nullable(),
    firstOrderOnly: z.boolean(),
    startsAt: z.string().nullable(),
    endsAt: z.string().nullable(),
    usageLimit: z.number().int().positive().nullable(),
    isActive: z.boolean(),
  })
  .superRefine((c, ctx) => {
    if (c.discountType === "percent" && (c.discountValue < 1 || c.discountValue > 90)) ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Percent discounts must be 1–90%" });
    if (c.startsAt && c.endsAt && new Date(c.endsAt) <= new Date(c.startsAt)) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End date must be after the start date" });
  });

const dateOrNull = (v: FormDataEntryValue | null, endOfDay = false) => {
  const s = String(v ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return new Date(`${s}T${endOfDay ? "23:59:59" : "00:00:00"}+05:30`).toISOString();
};

export async function saveCouponAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = formData.get("id") ? Number(formData.get("id")) : undefined;
  const type = formData.get("discountType") === "flat" ? "flat" : "percent";
  const valueRaw = String(formData.get("discountValue") ?? "");
  const parsed = couponSchema.safeParse({
    code: formData.get("code"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    discountType: type,
    discountValue: type === "flat" ? parseRupeesToPaise(valueRaw) ?? 0 : Math.trunc(Number(valueRaw) || 0),
    minOrderValue: parseRupeesToPaise(String(formData.get("minOrderValue") || "0")) ?? -1,
    maxDiscount: formData.get("maxDiscount") ? parseRupeesToPaise(String(formData.get("maxDiscount"))) : null,
    categoryId: formData.get("categoryId") ? Number(formData.get("categoryId")) : null,
    firstOrderOnly: formData.get("firstOrderOnly") === "on",
    startsAt: dateOrNull(formData.get("startsAt")),
    endsAt: dateOrNull(formData.get("endsAt"), true),
    usageLimit: formData.get("usageLimit") ? Math.trunc(Number(formData.get("usageLimit"))) : null,
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, errors, message: "Please fix the highlighted fields." };
  }
  const c = parsed.data;
  const clash = await db().get("SELECT id FROM coupons WHERE code = ? COLLATE NOCASE AND id <> ?", [c.code, id ?? -1]);
  if (clash) return { ok: false, errors: { code: "This code already exists." } };
  const values = [c.code, c.title, c.description, c.discountType, c.discountValue, c.minOrderValue, c.maxDiscount, c.categoryId, c.firstOrderOnly ? 1 : 0, c.startsAt, c.endsAt, c.usageLimit, c.isActive ? 1 : 0];
  if (id) {
    await db().run(
      `UPDATE coupons SET code = ?, title = ?, description = ?, discount_type = ?, discount_value = ?, min_order_value = ?, max_discount = ?, category_id = ?,
              first_order_only = ?, starts_at = ?, ends_at = ?, usage_limit = ?, is_active = ? WHERE id = ?`,
      [...values, id],
    );
  } else {
    await db().run(
      `INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_value, max_discount, category_id, first_order_only,
                            starts_at, ends_at, usage_limit, is_active, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      values,
    );
  }
  revalidatePath("/", "layout");
  redirect("/admin/coupons?saved=1");
}

export async function toggleCouponAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await db().run("UPDATE coupons SET is_active = ? WHERE id = ?", [formData.get("active") === "1" ? 1 : 0, Number(formData.get("id"))]);
  refresh();
}

export async function deleteCouponAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await db().batch([
    { sql: "DELETE FROM coupons WHERE id = ?", args: [Number(formData.get("id"))] },
    { sql: "UPDATE carts SET coupon_code = NULL WHERE coupon_code NOT IN (SELECT code FROM coupons)" },
  ]);
  revalidatePath("/", "layout");
  redirect("/admin/coupons?deleted=1");
}

export async function setReviewStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const status = formData.get("status") === "hidden" ? "hidden" : "published";
  await db().run("UPDATE reviews SET status = ? WHERE id = ?", [status, Number(formData.get("id"))]);
  refresh();
}

export async function deleteReviewAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await db().run("DELETE FROM reviews WHERE id = ?", [Number(formData.get("id"))]);
  refresh();
}

export async function toggleBannerAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await db().run("UPDATE banners SET is_active = ? WHERE id = ?", [formData.get("active") === "1" ? 1 : 0, Number(formData.get("id"))]);
  refresh();
}
