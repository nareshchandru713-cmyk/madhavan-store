import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/server-db";
import { isBrowseOnly } from "@/lib/browse-only";

export const SESSION_COOKIE = "mdv_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: "customer" | "admin";
  isDemo: boolean;
};

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/** Create a session row and set the session cookie (Server Actions / Route Handlers only). */
export async function createSession(userId: number): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db().batch([
    { sql: "DELETE FROM sessions WHERE user_id = ? AND expires_at < ?", args: [userId, new Date().toISOString()] },
    { sql: "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)", args: [hashToken(token), userId, expires.toISOString()] },
  ]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db().run("DELETE FROM sessions WHERE id = ?", [hashToken(token)]);
  store.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Nobody is signed in on a browse-only preview, so account, checkout and admin pages send visitors to the notice on /login.
  if (isBrowseOnly()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await db().get<{ id: number; email: string; name: string; phone: string; role: "customer" | "admin"; is_demo: number; expires_at: string }>(
    `SELECT u.id, u.email, u.name, u.phone, u.role, u.is_demo, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ?`,
    [hashToken(token)],
  );
  if (!row || new Date(row.expires_at) < new Date()) return null;
  return { id: row.id, email: row.email, name: row.name, phone: row.phone, role: row.role, isDemo: Boolean(row.is_demo) };
});

export async function requireUser(next = "/account"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/account?notice=admin-only");
  return user;
}

/** Only allow same-site relative redirects after sign-in. */
export function safeNext(next: unknown, fallback = "/account"): string {
  const value = typeof next === "string" ? next : "";
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : fallback;
}
