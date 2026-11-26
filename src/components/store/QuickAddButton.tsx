"use client";

import { Check, Loader2, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { addToCartAction } from "@/app/actions/cart";

export function QuickAddButton({ productId, hasVariants, slug, outOfStock }: { productId: number; hasVariants: boolean; slug: string; outOfStock: boolean }) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<"idle" | "added" | "error">("idle");
  const [message, setMessage] = useState("");

  if (outOfStock) {
    return (
      <span className="btn w-full cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500" aria-disabled>
        Out of stock
      </span>
    );
  }
  if (hasVariants) {
    return (
      <Link href={`/product/${slug}`} className="btn-outline w-full">
        Choose options
      </Link>
    );
  }
  return (
    <div className="w-full">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await addToCartAction({ productId, quantity: 1 });
            setState(res.ok ? "added" : "error");
            setMessage(res.message ?? "");
            if (res.ok) setTimeout(() => setState("idle"), 2200);
          })
        }
        className={`w-full ${state === "added" ? "btn bg-emerald-600 text-white" : "btn-primary"}`}
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : state === "added" ? <Check size={16} /> : <ShoppingCart size={16} />}
        {state === "added" ? "Added" : "Add to cart"}
      </button>
      {state === "error" && <p className="mt-1 text-xs text-rose-600">{message}</p>}
    </div>
  );
}
