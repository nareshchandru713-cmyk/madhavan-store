import { INDIAN_STATES } from "@/lib/validation";

type Values = Partial<Record<"label" | "fullName" | "phone" | "line1" | "line2" | "landmark" | "city" | "state" | "pincode", string>>;

export function AddressFields({ errors = {}, defaults = {}, showDefaultToggle = true }: { errors?: Record<string, string>; defaults?: Values; showDefaultToggle?: boolean }) {
  const field = (name: keyof Values, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, className = "") => (
    <div className={className}>
      <label htmlFor={`addr-${name}`} className="label">
        {label}
      </label>
      <input id={`addr-${name}`} name={name} defaultValue={defaults[name]} className="input" aria-invalid={Boolean(errors[name])} {...props} />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("fullName", "Full name", { autoComplete: "name", required: true })}
      {field("phone", "Mobile number", { autoComplete: "tel", inputMode: "tel", placeholder: "10-digit mobile number", required: true })}
      {field("line1", "Flat / house no., building, street", { autoComplete: "address-line1", required: true }, "sm:col-span-2")}
      {field("line2", "Area / locality (optional)", { autoComplete: "address-line2" })}
      {field("landmark", "Landmark (optional)")}
      {field("city", "City", { autoComplete: "address-level2", required: true })}
      <div>
        <label htmlFor="addr-state" className="label">
          State
        </label>
        <select id="addr-state" name="state" defaultValue={defaults.state ?? ""} className="input" required aria-invalid={Boolean(errors.state)}>
          <option value="" disabled>
            Select state
          </option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {errors.state && <p className="field-error">{errors.state}</p>}
      </div>
      {field("pincode", "PIN code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 6, required: true })}
      {field("label", "Save as (e.g. Home, Work)", { placeholder: "Home" })}
      {showDefaultToggle && (
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
          <input type="checkbox" name="isDefault" className="h-4 w-4 rounded accent-brand-700" /> Make this my default address
        </label>
      )}
    </div>
  );
}
