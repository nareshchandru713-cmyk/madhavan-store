"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server-db";
import { getCurrentUser } from "@/lib/auth/session";
import { createAddress, deleteAddress, setDefaultAddress } from "@/lib/data/account";
import { getUserReview, upsertReview } from "@/lib/data/reviews";
import { type ActionResult, addressFromForm, fieldErrors, formValue } from "@/lib/validation";

export async function saveAddressAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  const parsed = addressFromForm(formData);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  await createAddress(user.id, parsed.data);
  refresh();
  return { ok: true, message: "Address saved." };
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await deleteAddress(user.id, Number(formData.get("id")));
  refresh();
}

export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await setDefaultAddress(user.id, Number(formData.get("id")));
  refresh();
}

const reviewSchema = z.object({
  productId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1, "Choose a star rating").max(5),
  title: z.string().trim().min(3, "Add a short title").max(80),
  body: z.string().trim().min(10, "Tell other shoppers a little more (at least 10 characters)").max(1500),
});

export async function submitReviewAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in to write a review." };
  const parsed = reviewSchema.safeParse({
    productId: formValue(formData, "productId"),
    rating: formValue(formData, "rating") || 0,
    title: formValue(formData, "title"),
    body: formValue(formData, "body"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const product = await db().get("SELECT id FROM products WHERE id = ? AND is_active = 1", [parsed.data.productId]);
  if (!product) return { ok: false, message: "This product is no longer available." };
  const hadReview = Boolean(await getUserReview(parsed.data.productId, user.id));
  const [first, ...rest] = user.name.trim().split(/\s+/);
  const displayName = rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
  await upsertReview({ ...parsed.data, userId: user.id, displayName });
  refresh();
  return { ok: true, message: hadReview ? "Your review has been updated." : "Thanks! Your review is now live." };
}
