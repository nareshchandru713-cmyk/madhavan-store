"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useFormAction } from "@/components/ui/useFormAction";
import { loginAction, registerAction } from "@/app/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [state, formProps, pending] = useFormAction(loginAction, null);
  return (
    <form {...formProps} className="space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="login-email" className="label">
          Email address
        </label>
        <input id="login-email" name="email" type="email" autoComplete="email" required className="input" />
        {state?.errors?.email && <p className="field-error">{state.errors.email}</p>}
      </div>
      <div>
        <label htmlFor="login-password" className="label">
          Password
        </label>
        <input id="login-password" name="password" type="password" autoComplete="current-password" required className="input" />
        {state?.errors?.password && <p className="field-error">{state.errors.password}</p>}
      </div>
      {state?.message && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending && <Loader2 size={16} className="animate-spin" />} Sign in
      </button>
      <p className="text-center text-sm text-slate-600">
        New here?{" "}
        <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, formProps, pending] = useFormAction(registerAction, null);
  const err = state?.errors ?? {};
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`reg-${name}`} className="label">
        {label}
      </label>
      <input id={`reg-${name}`} name={name} className="input" aria-invalid={Boolean(err[name])} {...props} />
      {err[name] && <p className="field-error">{err[name]}</p>}
    </div>
  );
  return (
    <form {...formProps} className="space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {field("name", "Full name", { autoComplete: "name", required: true })}
      {field("email", "Email address", { type: "email", autoComplete: "email", required: true })}
      {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "10-digit mobile number", required: true })}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("password", "Password", { type: "password", autoComplete: "new-password", required: true, minLength: 8 })}
        {field("confirm", "Confirm password", { type: "password", autoComplete: "new-password", required: true })}
      </div>
      {state?.message && <p className="text-sm text-rose-600">{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending && <Loader2 size={16} className="animate-spin" />} Create account
      </button>
      <p className="text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
