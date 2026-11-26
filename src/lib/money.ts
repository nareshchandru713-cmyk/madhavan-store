/**
 * Money helpers. Every amount in the app is an integer number of paise
 * (₹1 = 100 paise); conversion to rupees only happens for display.
 */

const whole = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const withPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(paise: number): string {
  if (!Number.isFinite(paise)) return "—";
  const sign = paise < 0 ? "−" : "";
  const abs = Math.abs(Math.round(paise));
  const formatted = abs % 100 === 0 ? whole.format(abs / 100) : withPaise.format(abs / 100);
  return sign + formatted;
}

/** Convert a rupee amount typed by a person ("1,499", "₹ 1499.50") into paise. */
export function parseRupeesToPaise(input: string | null | undefined): number | null {
  if (input == null) return null;
  const cleaned = String(input).replace(/[₹,\s]/g, "").replace(/^rs\.?/i, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const rupees = Number(match[1]);
  const paise = match[2] ? Number(match[2].padEnd(2, "0")) : 0;
  return rupees * 100 + paise;
}

/** Paise → plain rupee string for form inputs ("1499" or "1499.50"). */
export function paiseToInput(paise: number): string {
  const rupees = Math.trunc(paise / 100);
  const rest = Math.abs(paise % 100);
  return rest === 0 ? String(rupees) : `${rupees}.${String(rest).padStart(2, "0")}`;
}

export const rupees = (amount: number): number => Math.round(amount * 100);
