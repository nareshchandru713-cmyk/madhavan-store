"use client";

import { Check, Copy, Ticket } from "lucide-react";
import { useState } from "react";

export type CouponCardData = {
  code: string;
  title: string;
  description: string;
  validity: string;
  scope: string;
};

export function CouponCard({ coupon }: { coupon: CouponCardData }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative flex overflow-hidden rounded-2xl border border-dashed border-brand-300 bg-white">
      <div className="flex w-14 shrink-0 items-center justify-center bg-brand-700 text-white">
        <Ticket size={22} className="-rotate-12" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-4">
        <p className="text-sm font-bold text-slate-900">{coupon.title}</p>
        <p className="text-xs leading-5 text-slate-600">{coupon.description}</p>
        <p className="text-[11px] text-slate-500">
          {coupon.scope} · {coupon.validity}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <code className="rounded-lg bg-marigold-50 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-marigold-700 ring-1 ring-marigold-200">{coupon.code}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard
                ?.writeText(coupon.code)
                .then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                })
                // Clipboard access can be refused (e.g. an http:// page); the code stays visible to copy by hand.
                .catch(() => undefined);
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}
