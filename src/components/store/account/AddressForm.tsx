"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { useFormAction } from "@/components/ui/useFormAction";
import { saveAddressAction } from "@/app/actions/account";
import { AddressFields } from "@/components/store/AddressFields";

export function AddressForm({ defaultName, defaultPhone }: { defaultName: string; defaultPhone: string }) {
  const [open, setOpen] = useState(false);
  const [state, formProps, pending] = useFormAction(saveAddressAction, null);
  // Close the form once a save succeeds (derived from the latest action result).
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state?.ok) setOpen(false);
  }

  if (!open) {
    return (
      <div>
        <button type="button" onClick={() => setOpen(true)} className="btn-outline">
          <Plus size={16} /> Add a new address
        </button>
        {state?.ok && <p className="mt-2 text-sm text-emerald-700">{state.message}</p>}
      </div>
    );
  }
  return (
    <form {...formProps} className="rounded-2xl border border-slate-200 p-5" noValidate>
      <AddressFields errors={state?.errors} defaults={{ fullName: defaultName, phone: defaultPhone }} />
      <div className="mt-5 flex gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save address"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}
