"use client";

import Link from "next/link";
import { AlertTriangle, Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { removeCartItemAction, updateCartItemAction } from "@/app/actions/cart";
import { ProductImage } from "@/components/ui/ProductImage";
import { formatINR } from "@/lib/money";
import { MAX_QTY_PER_LINE } from "@/lib/pricing";
import type { CartLine } from "@/lib/data/cart";

export function CartLineItem({ line }: { line: CartLine }) {
  const [pending, startTransition] = useTransition();
  const max = Math.max(1, Math.min(line.stock, MAX_QTY_PER_LINE));
  const setQty = (q: number) => startTransition(async () => void (await updateCartItemAction(line.itemId, q)));
  const unavailable = line.purchasableQty === 0;

  return (
    <li className={`flex gap-4 py-5 ${pending ? "opacity-60" : ""}`} data-testid="cart-line">
      <Link href={`/product/${line.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 sm:h-28 sm:w-28">
        <ProductImage src={line.image} alt={line.imageAlt} categorySlug={line.categorySlug} className={unavailable ? "opacity-50 grayscale" : ""} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{line.brandName}</p>
        <Link href={`/product/${line.slug}`} className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-brand-700">
          {line.name}
        </Link>
        {line.variantName && (
          <p className="text-xs text-slate-500">
            {line.variantLabel || "Option"}: <span className="font-medium text-slate-700">{line.variantName}</span>
          </p>
        )}
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-bold text-slate-900">{formatINR(line.unitPrice)}</span>
          {line.discountPercent > 0 && (
            <>
              <span className="text-xs text-slate-500 line-through">{formatINR(line.unitMrp)}</span>
              <span className="text-xs font-bold text-emerald-600">{line.discountPercent}% off</span>
            </>
          )}
        </div>
        {line.issue && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <AlertTriangle size={14} /> {line.issue}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
          {!unavailable && (
            <div className="flex items-center rounded-xl border border-slate-300 bg-white">
              <button type="button" onClick={() => setQty(line.quantity - 1)} disabled={pending || line.quantity <= 1} className="grid h-9 w-9 place-items-center text-slate-600 disabled:opacity-40" aria-label={`Decrease quantity of ${line.name}`}>
                <Minus size={15} />
              </button>
              <span className="w-9 text-center text-sm font-bold tabular-nums" data-testid="line-qty">
                {pending ? <Loader2 size={14} className="mx-auto animate-spin" /> : line.quantity}
              </span>
              <button type="button" onClick={() => setQty(line.quantity + 1)} disabled={pending || line.quantity >= max} className="grid h-9 w-9 place-items-center text-slate-600 disabled:opacity-40" aria-label={`Increase quantity of ${line.name}`}>
                <Plus size={15} />
              </button>
            </div>
          )}
          {line.issue && !unavailable && line.quantity > line.stock && (
            <button type="button" onClick={() => setQty(line.stock)} className="text-xs font-semibold text-brand-700 hover:underline">
              Update to {line.stock}
            </button>
          )}
          <button type="button" onClick={() => startTransition(async () => void (await removeCartItemAction(line.itemId)))} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-rose-600">
            <Trash2 size={15} /> Remove
          </button>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-extrabold text-slate-900" data-testid="line-total">
          {formatINR(line.lineTotal)}
        </p>
        {line.lineMrp > line.lineTotal && <p className="text-xs text-slate-500 line-through">{formatINR(line.lineMrp)}</p>}
      </div>
    </li>
  );
}
