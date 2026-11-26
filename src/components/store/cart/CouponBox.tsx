"use client";

import { BadgePercent, Loader2, X } from "lucide-react";
import { useActionState, useTransition } from "react";
import { applyCouponAction, removeCouponAction } from "@/app/actions/cart";

export function CouponBox({
  applied,
  appliedOk,
  reason,
  suggestions,
}: {
  applied: string | null;
  appliedOk: boolean;
  reason?: string;
  suggestions: Array<{ code: string; title: string }>;
}) {
  const [state, action, pending] = useActionState(applyCouponAction, null);
  const [removing, startRemove] = useTransition();

  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-500">
        <BadgePercent size={16} /> Coupons
      </h2>
      {applied ? (
        <div className={`mt-3 flex items-start gap-3 rounded-xl p-3 ring-1 ${appliedOk ? "bg-emerald-50 ring-emerald-200" : "bg-amber-50 ring-amber-200"}`}>
          <div className="flex-1 text-sm">
            <p className="font-bold text-slate-900">
              <code>{applied}</code> {appliedOk ? "applied" : "can't be applied"}
            </p>
            {!appliedOk && reason && <p className="mt-0.5 text-amber-800">{reason}</p>}
          </div>
          <button
            type="button"
            onClick={() => startRemove(async () => void (await removeCouponAction()))}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-600"
            disabled={removing}
          >
            {removing ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />} Remove
          </button>
        </div>
      ) : (
        <form action={action} className="mt-3 flex gap-2">
          <label htmlFor="coupon-code" className="sr-only">
            Coupon code
          </label>
          <input id="coupon-code" name="code" placeholder="Enter coupon code" autoComplete="off" className="input uppercase placeholder:normal-case" />
          <button type="submit" disabled={pending} className="btn-outline shrink-0">
            {pending ? <Loader2 size={16} className="animate-spin" /> : "Apply"}
          </button>
        </form>
      )}
      {state?.message && !applied && <p className={`mt-2 text-sm ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</p>}
      {!applied && suggestions.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-500">Available offers:</p>
          <ul className="mt-1.5 space-y-1.5">
            {suggestions.map((s) => (
              <li key={s.code}>
                <form action={action}>
                  <input type="hidden" name="code" value={s.code} />
                  <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-slate-50">
                    <code className="rounded bg-marigold-50 px-1.5 py-0.5 font-bold text-marigold-700 ring-1 ring-marigold-200">{s.code}</code>
                    <span className="text-slate-600">{s.title}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
