"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { adjustStockAction, saveCouponAction, updateOrderStatusAction } from "@/app/admin/actions";
import { useFormAction } from "@/components/ui/useFormAction";

export function OrderStatusForm({ orderId, options }: { orderId: number; options: Array<{ value: string; label: string }> }) {
  const [state, formProps, pending] = useFormAction(updateOrderStatusAction, null);
  if (!options.length) return <p className="text-sm text-slate-500">This order is closed — no further status changes.</p>;
  return (
    <form {...formProps} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label htmlFor="order-status" className="label">
          Move order to
        </label>
        <select id="order-status" name="status" className="input" defaultValue={options[0].value}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="order-note" className="label">
          Note for the timeline <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input id="order-note" name="note" className="input" placeholder="e.g. Shipped via BlueDart, AWB 1234" maxLength={300} />
      </div>
      {state?.message && <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <Loader2 size={16} className="animate-spin" />} Update status
      </button>
    </form>
  );
}

export function AdjustStockForm({ targets }: { targets: Array<{ value: string; label: string; stock: number }> }) {
  const [state, formProps, pending] = useFormAction(adjustStockAction, null);
  const [target, setTarget] = useState(targets[0]?.value ?? "");
  const current = targets.find((t) => t.value === target);
  return (
    <form {...formProps} className="space-y-3">
      <div>
        <label htmlFor="stock-target" className="label">
          Product / option
        </label>
        <select id="stock-target" name="target" value={target} onChange={(e) => setTarget(e.target.value)} className="input">
          {targets.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label} — {t.stock} in stock
            </option>
          ))}
        </select>
        {current && <p className="mt-1 text-xs text-slate-500">Current stock: {current.stock}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="stock-change" className="label">
            Change
          </label>
          <input id="stock-change" name="change" type="number" step={1} className="input" placeholder="+50 or -3" required />
        </div>
        <div>
          <label htmlFor="stock-reason" className="label">
            Reason
          </label>
          <select id="stock-reason" name="reason" className="input" defaultValue="restock">
            <option value="restock">Restock</option>
            <option value="adjustment">Stock count adjustment</option>
            <option value="return">Customer return</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="stock-note" className="label">
          Note <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input id="stock-note" name="note" className="input" placeholder="Supplier invoice, count discrepancy…" maxLength={200} />
      </div>
      {state?.message && <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <Loader2 size={16} className="animate-spin" />} Record stock movement
      </button>
    </form>
  );
}

export type CouponFormValues = {
  id?: number;
  code: string;
  title: string;
  description: string;
  discountType: "percent" | "flat";
  discountValue: string;
  minOrderValue: string;
  maxDiscount: string;
  categoryId: string;
  firstOrderOnly: boolean;
  startsAt: string;
  endsAt: string;
  usageLimit: string;
  isActive: boolean;
};

export function CouponForm({ initial, categories }: { initial: CouponFormValues; categories: Array<{ id: number; name: string }> }) {
  const [state, formProps, pending] = useFormAction(saveCouponAction, null);
  const [type, setType] = useState(initial.discountType);
  const e = state?.errors ?? {};
  const err = (k: string) => (e[k] ? <p className="field-error">{e[k]}</p> : null);
  return (
    <form {...formProps} className="card grid gap-4 p-5 sm:grid-cols-2" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <label htmlFor="c-code" className="label">
          Code
        </label>
        <input id="c-code" name="code" defaultValue={initial.code} className="input font-mono uppercase" required />
        {err("code")}
      </div>
      <div>
        <label htmlFor="c-title" className="label">
          Title
        </label>
        <input id="c-title" name="title" defaultValue={initial.title} className="input" required />
        {err("title")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-desc" className="label">
          Description shown to shoppers
        </label>
        <input id="c-desc" name="description" defaultValue={initial.description} className="input" />
      </div>
      <div>
        <label htmlFor="c-type" className="label">
          Discount type
        </label>
        <select id="c-type" name="discountType" value={type} onChange={(ev) => setType(ev.target.value as "percent" | "flat")} className="input">
          <option value="percent">Percentage</option>
          <option value="flat">Flat amount (₹)</option>
        </select>
      </div>
      <div>
        <label htmlFor="c-value" className="label">
          {type === "percent" ? "Discount (%)" : "Discount (₹)"}
        </label>
        <input id="c-value" name="discountValue" defaultValue={initial.discountValue} inputMode="decimal" className="input" required />
        {err("discountValue")}
      </div>
      <div>
        <label htmlFor="c-min" className="label">
          Minimum order value (₹)
        </label>
        <input id="c-min" name="minOrderValue" defaultValue={initial.minOrderValue} inputMode="decimal" className="input" />
        {err("minOrderValue")}
      </div>
      <div>
        <label htmlFor="c-max" className="label">
          Maximum discount (₹) <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input id="c-max" name="maxDiscount" defaultValue={initial.maxDiscount} inputMode="decimal" className="input" />
      </div>
      <div>
        <label htmlFor="c-cat" className="label">
          Applies to
        </label>
        <select id="c-cat" name="categoryId" defaultValue={initial.categoryId} className="input">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} only
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="c-limit" className="label">
          Usage limit <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input id="c-limit" name="usageLimit" type="number" min={1} defaultValue={initial.usageLimit} className="input" />
      </div>
      <div>
        <label htmlFor="c-start" className="label">
          Starts on
        </label>
        <input id="c-start" name="startsAt" type="date" defaultValue={initial.startsAt} className="input" />
      </div>
      <div>
        <label htmlFor="c-end" className="label">
          Ends on
        </label>
        <input id="c-end" name="endsAt" type="date" defaultValue={initial.endsAt} className="input" />
        {err("endsAt")}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="firstOrderOnly" defaultChecked={initial.firstOrderOnly} className="h-4 w-4 rounded accent-brand-700" /> First order only
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="h-4 w-4 rounded accent-brand-700" /> Active
      </label>
      {state?.message && !state.ok && <p className="text-sm text-rose-600 sm:col-span-2">{state.message}</p>}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending && <Loader2 size={16} className="animate-spin" />} {initial.id ? "Save coupon" : "Create coupon"}
        </button>
      </div>
    </form>
  );
}
