"use client";

import Link from "next/link";
import { Check, Loader2, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { addToCartAction, buyNowAction } from "@/app/actions/cart";
import { Price } from "@/components/ui/Price";
import { MAX_QTY_PER_LINE } from "@/lib/pricing";
import type { ProductVariant } from "@/lib/data/types";
import { WishlistButton } from "../WishlistButton";

type Props = {
  productId: number;
  originalPrice: number;
  sellingPrice: number;
  stock: number;
  lowStockThreshold: number;
  variantLabel: string;
  variants: ProductVariant[];
  wishlisted: boolean;
  signedIn: boolean;
};

export function PurchasePanel(props: Props) {
  const hasVariants = props.variants.length > 0;
  const firstAvailable = props.variants.find((v) => v.stock > 0) ?? props.variants[0];
  const [variantId, setVariantId] = useState<number | null>(firstAvailable?.id ?? null);
  const [qty, setQty] = useState(1);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const variant = useMemo(() => props.variants.find((v) => v.id === variantId) ?? null, [props.variants, variantId]);
  const price = variant ? { op: variant.originalPrice, sp: variant.sellingPrice } : { op: props.originalPrice, sp: props.sellingPrice };
  const stock = variant ? variant.stock : props.stock;
  const maxQty = Math.max(0, Math.min(stock, MAX_QTY_PER_LINE));
  const outOfStock = stock <= 0;

  const run = (kind: "cart" | "buy") => {
    setFeedback(null);
    startTransition(async () => {
      const input = { productId: props.productId, variantId: variant?.id ?? null, quantity: Math.max(1, Math.min(qty, maxQty)) };
      const res = kind === "buy" ? await buyNowAction(input) : await addToCartAction(input);
      if (res) setFeedback({ ok: res.ok, text: res.message ?? (res.ok ? "Added to your cart." : "Something went wrong.") });
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <Price sellingPrice={price.sp} originalPrice={price.op} size="lg" showSavings />
        <p className="mt-1 text-xs text-slate-500">Inclusive of all taxes</p>
      </div>

      {hasVariants && (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-800">
            {props.variantLabel || "Option"}: <span className="font-normal text-slate-600">{variant?.name}</span>
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={props.variantLabel || "Option"}>
            {props.variants.map((v) => {
              const selected = v.id === variantId;
              const soldOut = v.stock <= 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={soldOut}
                  onClick={() => {
                    setVariantId(v.id);
                    setQty(1);
                    setFeedback(null);
                  }}
                  className={`relative min-w-14 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                    selected ? "border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                  } ${soldOut ? "cursor-not-allowed border-dashed text-slate-400 line-through opacity-60" : ""}`}
                  aria-label={`${v.name}${v.hasOwnPrice ? `, ₹${(v.sellingPrice / 100).toLocaleString("en-IN")}` : ""}${soldOut ? ", out of stock" : ""}`}
                  title={soldOut ? "Out of stock" : undefined}
                >
                  {v.name}
                  {v.hasOwnPrice && !soldOut && <span className="block text-[11px] font-medium text-slate-500 no-underline">₹{(v.sellingPrice / 100).toLocaleString("en-IN")}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="text-sm">
        {outOfStock ? (
          <p className="font-semibold text-rose-600">Currently out of stock</p>
        ) : stock <= props.lowStockThreshold ? (
          <p className="font-semibold text-amber-700">Hurry — only {stock} left in stock</p>
        ) : (
          <p className="font-semibold text-emerald-700">In stock</p>
        )}
      </div>

      {!outOfStock && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-700">Quantity</span>
          <div className="flex items-center rounded-xl border border-slate-300 bg-white">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="grid h-10 w-10 place-items-center text-slate-600 disabled:opacity-40" aria-label="Decrease quantity">
              <Minus size={16} />
            </button>
            <span className="w-10 text-center text-sm font-bold tabular-nums" aria-live="polite">
              {qty}
            </span>
            <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} className="grid h-10 w-10 place-items-center text-slate-600 disabled:opacity-40" aria-label="Increase quantity">
              <Plus size={16} />
            </button>
          </div>
          <span className="text-xs text-slate-500">Max {maxQty} per order</span>
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button type="button" onClick={() => run("cart")} disabled={pending || outOfStock} className="btn-primary flex-1 py-3 text-base">
          {pending ? <Loader2 size={18} className="animate-spin" /> : <ShoppingCart size={18} />}
          Add to cart
        </button>
        <button type="button" onClick={() => run("buy")} disabled={pending || outOfStock} className="btn-accent flex-1 py-3 text-base">
          <Zap size={18} /> Buy now
        </button>
      </div>
      <WishlistButton productId={props.productId} initial={props.wishlisted} signedIn={props.signedIn} variant="button" />

      {feedback && (
        <div role="status" className={`flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 text-sm ${feedback.ok ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"}`}>
          {feedback.ok && <Check size={16} />}
          <span className="flex-1">{feedback.text}</span>
          {feedback.ok && (
            <Link href="/cart" className="font-bold underline underline-offset-2">
              View cart
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
