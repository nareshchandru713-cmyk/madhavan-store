"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { useFormAction } from "@/components/ui/useFormAction";
import { submitReviewAction } from "@/app/actions/account";

export function ReviewForm({ productId, existing }: { productId: number; existing?: { rating: number; title: string; body: string } | null }) {
  const [state, formProps, pending] = useFormAction(submitReviewAction, null);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);

  return (
    <form {...formProps} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <div>
        <span className="label">Your rating</span>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="p-0.5"
            >
              <Star size={28} className={(hover || rating) >= n ? "text-amber-400" : "text-slate-300"} fill="currentColor" strokeWidth={0} />
            </button>
          ))}
        </div>
        {state?.errors?.rating && <p className="field-error">{state.errors.rating}</p>}
      </div>
      <div>
        <label htmlFor="review-title" className="label">
          Title
        </label>
        <input id="review-title" name="title" defaultValue={existing?.title} maxLength={80} className="input" placeholder="Sum it up in a few words" />
        {state?.errors?.title && <p className="field-error">{state.errors.title}</p>}
      </div>
      <div>
        <label htmlFor="review-body" className="label">
          Review
        </label>
        <textarea id="review-body" name="body" defaultValue={existing?.body} rows={4} maxLength={1500} className="input" placeholder="What did you like or dislike? How are you using it?" />
        {state?.errors?.body && <p className="field-error">{state.errors.body}</p>}
      </div>
      {state?.message && <p className={`text-sm font-medium ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Submitting…" : existing ? "Update review" : "Submit review"}
      </button>
    </form>
  );
}
