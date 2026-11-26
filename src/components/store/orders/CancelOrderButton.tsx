"use client";

import { useActionState } from "react";
import { cancelMyOrderAction } from "@/app/actions/checkout";

export function CancelOrderButton({ orderNumber, label = "Cancel order" }: { orderNumber: string; label?: string }) {
  const [state, action, pending] = useActionState(cancelMyOrderAction, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Cancel this order? Items will be returned to stock.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <button type="submit" disabled={pending} className="btn-danger">
        {pending ? "Cancelling…" : label}
      </button>
      {state?.message && <p className={`mt-2 text-sm ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</p>}
    </form>
  );
}
