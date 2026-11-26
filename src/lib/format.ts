import { formatINR } from "./money";
import type { CouponRecord } from "./data/coupons";

const TZ = "Asia/Kolkata";

export function formatDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

export function formatDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });
}

export function relativeDays(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

export function couponCardData(c: CouponRecord) {
  const scope = c.firstOrderOnly ? "First order only" : c.categoryName ? `${c.categoryName} only` : "All categories";
  const min = c.minOrderValue > 0 ? `Min. ${formatINR(c.minOrderValue)}` : "No minimum";
  const validity = c.endsAt ? `valid till ${formatDate(c.endsAt)}` : "no expiry";
  return { code: c.code, title: c.title, description: c.description, scope, validity: `${min}, ${validity}` };
}
