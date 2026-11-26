"use client";

import { Banknote, CreditCard, FlaskConical, Loader2, Lock, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { useFormAction } from "@/components/ui/useFormAction";
import { placeOrderAction } from "@/app/actions/checkout";
import { AddressFields } from "@/components/store/AddressFields";
import { formatINR } from "@/lib/money";
import type { Address } from "@/lib/data/account";

export function CheckoutForm({ addresses, total, defaultName, defaultPhone }: { addresses: Address[]; total: number; defaultName: string; defaultPhone: string }) {
  const [state, formProps, pending] = useFormAction(placeOrderAction, null);
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addressId, setAddressId] = useState<string>(defaultAddress ? String(defaultAddress.id) : "new");
  const [payment, setPayment] = useState<"cod" | "test_online">("test_online");
  const errors = state?.errors ?? {};

  return (
    <form {...formProps} className="space-y-5" noValidate>
      <input type="hidden" name="expectedTotal" value={total} />
      <section className="card p-5">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-700 text-sm text-white">1</span> Delivery address
        </h2>
        <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Delivery address">
          {addresses.map((a) => (
            <label key={a.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${addressId === String(a.id) ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600" : "border-slate-200 hover:border-slate-300"}`}>
              <input type="radio" name="addressId" value={a.id} checked={addressId === String(a.id)} onChange={() => setAddressId(String(a.id))} className="mt-1 h-4 w-4 accent-brand-700" />
              <span className="text-sm">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                  {a.fullName}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">{a.label}</span>
                  {a.isDefault && <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-800">Default</span>}
                </span>
                <span className="mt-1 block text-slate-600">
                  {[a.line1, a.line2, a.landmark].filter(Boolean).join(", ")}, {a.city}, {a.state} – {a.pincode}
                </span>
                <span className="mt-0.5 block text-slate-500">Phone: {a.phone}</span>
              </span>
            </label>
          ))}
          <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${addressId === "new" ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600" : "border-dashed border-slate-300 hover:border-slate-400"}`}>
            <input type="radio" name="addressId" value="new" checked={addressId === "new"} onChange={() => setAddressId("new")} className="h-4 w-4 accent-brand-700" />
            <span className="flex items-center gap-2 text-sm font-semibold text-brand-800">
              <Plus size={16} /> Deliver to a new address
            </span>
          </label>
        </div>
        {errors.addressId && <p className="field-error">{errors.addressId}</p>}
        {addressId === "new" && (
          <div className="mt-5 border-t border-slate-100 pt-5">
            <AddressFields errors={errors} defaults={{ fullName: defaultName, phone: defaultPhone }} showDefaultToggle={false} />
            <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="saveAddress" defaultChecked className="h-4 w-4 rounded accent-brand-700" /> Save this address to my account
            </label>
          </div>
        )}
      </section>

      <section className="card p-5">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-700 text-sm text-white">2</span> Payment method
        </h2>
        <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Payment method">
          <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${payment === "test_online" ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600" : "border-slate-200 hover:border-slate-300"}`}>
            <input type="radio" name="paymentMethod" value="test_online" checked={payment === "test_online"} onChange={() => setPayment("test_online")} className="mt-1 h-4 w-4 accent-brand-700" />
            <span className="text-sm">
              <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                <CreditCard size={16} /> Online payment
                <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                  <FlaskConical size={11} /> Test mode
                </span>
              </span>
              <span className="mt-1 block text-slate-600">
                You&apos;ll continue to a simulated payment page where you can approve or decline the payment. No card details are collected and no real money is charged.
              </span>
            </span>
          </label>
          <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${payment === "cod" ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600" : "border-slate-200 hover:border-slate-300"}`}>
            <input type="radio" name="paymentMethod" value="cod" checked={payment === "cod"} onChange={() => setPayment("cod")} className="mt-1 h-4 w-4 accent-brand-700" />
            <span className="text-sm">
              <span className="flex items-center gap-2 font-semibold text-slate-900">
                <Banknote size={16} /> Cash on delivery
              </span>
              <span className="mt-1 block text-slate-600">Pay when your order arrives. The order is confirmed immediately.</span>
            </span>
          </label>
        </div>
        {errors.paymentMethod && <p className="field-error">{errors.paymentMethod}</p>}
      </section>

      {state?.message && !state.ok && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200">
          {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-accent w-full py-3.5 text-base" data-testid="place-order">
        {pending ? <Loader2 size={18} className="animate-spin" /> : payment === "cod" ? <MapPin size={18} /> : <Lock size={18} />}
        {payment === "cod" ? `Place order · ${formatINR(total)}` : `Continue to test payment · ${formatINR(total)}`}
      </button>
      <p className="text-center text-xs text-slate-500">By placing this order you agree to the store&apos;s terms. This is a demo checkout running in test mode.</p>
    </form>
  );
}
