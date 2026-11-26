"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server-db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, safeNext } from "@/lib/auth/session";
import { mergeGuestCart } from "@/lib/data/cart";
import { demoAdminQuickLoginEnabled, demoQuickLoginEnabled } from "@/lib/env";
import { DEMO_ADMIN, DEMO_CUSTOMERS } from "@/lib/seed/demo-data";
import { type ActionResult, fieldErrors, formValue, phoneSchema } from "@/lib/validation";
import { BROWSE_ONLY_MESSAGE, isBrowseOnly } from "@/lib/browse-only";

const loginSchema = z.object({
  email: z.email("Enter a valid email address").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Enter your password"),
});

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  if (isBrowseOnly()) return { ok: false, message: BROWSE_ONLY_MESSAGE };
  const parsed = loginSchema.safeParse({ email: formValue(formData, "email").trim(), password: formValue(formData, "password") });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const user = await db().get<{ id: number; password_hash: string; role: string }>("SELECT id, password_hash, role FROM users WHERE email = ?", [parsed.data.email]);
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return { ok: false, message: "That email and password don't match an account." };
  }
  await createSession(user.id);
  await mergeGuestCart(user.id);
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next"), user.role === "admin" ? "/admin" : "/account"));
}

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    email: z.email("Enter a valid email address").transform((v) => v.toLowerCase()),
    phone: phoneSchema,
    password: z.string().min(8, "Use at least 8 characters").max(128),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ["confirm"] });

export async function registerAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  if (isBrowseOnly()) return { ok: false, message: BROWSE_ONLY_MESSAGE };
  const parsed = registerSchema.safeParse({
    name: formValue(formData, "name"),
    email: formValue(formData, "email").trim(),
    phone: formValue(formData, "phone"),
    password: formValue(formData, "password"),
    confirm: formValue(formData, "confirm"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const taken = { ok: false, errors: { email: "An account with this email already exists. Try signing in." } } as const;
  if (await db().get("SELECT 1 AS found FROM users WHERE email = ?", [parsed.data.email])) return taken;
  const created = await db().get<{ id: number }>(
    "INSERT INTO users (email, name, phone, password_hash, role, is_demo) VALUES (?, ?, ?, ?, 'customer', 0) ON CONFLICT(email) DO NOTHING RETURNING id",
    [parsed.data.email, parsed.data.name, parsed.data.phone, hashPassword(parsed.data.password)],
  );
  if (!created) return taken;
  const id = created.id;
  await createSession(id);
  await mergeGuestCart(id);
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next"), "/account?welcome=1"));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

/** Demo environment only: sign in as a seeded demo account without typing a password. */
export async function demoLoginAction(formData: FormData): Promise<void> {
  if (isBrowseOnly() || !demoQuickLoginEnabled()) redirect("/login");
  const role = formData.get("role") === "admin" ? "admin" : "customer";
  // Public deployments can switch off the one-click admin sign-in (DEMO_ADMIN_QUICK_LOGIN=false).
  if (role === "admin" && !demoAdminQuickLoginEnabled()) redirect("/login");
  const email = role === "admin" ? DEMO_ADMIN.email : DEMO_CUSTOMERS[0].email;
  const user = await db().get<{ id: number }>("SELECT id FROM users WHERE email = ? AND is_demo = 1", [email]);
  if (!user) redirect("/login?error=demo-missing");
  await createSession(user.id);
  await mergeGuestCart(user.id);
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next"), role === "admin" ? "/admin" : "/account"));
}
