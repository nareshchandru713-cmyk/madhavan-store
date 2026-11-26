import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FlaskConical, ShieldCheck, ShoppingBag } from "lucide-react";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { demoAdminQuickLoginEnabled, demoQuickLoginEnabled } from "@/lib/env";
import { DEMO_ADMIN, DEMO_CUSTOMERS } from "@/lib/seed/demo-data";
import { demoLoginAction } from "@/app/actions/auth";
import { LoginForm } from "@/components/store/auth/AuthForms";
import { BrowseOnlyCard } from "@/components/store/BrowseOnlyCard";
import { isBrowseOnly } from "@/lib/browse-only";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (isBrowseOnly()) return <BrowseOnlyCard title="Sign-in is turned off on this preview" />;
  const user = await getCurrentUser();
  if (user) redirect(safeNext(next, user.role === "admin" ? "/admin" : "/account"));
  const nextPath = next ? safeNext(next) : undefined;

  return (
    <div className="container-page py-10">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
        <section className="card p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Track orders, save addresses and keep your wishlist and cart across devices.</p>
          <div className="mt-6">
            <LoginForm next={nextPath} />
          </div>
        </section>
        {demoQuickLoginEnabled() && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <FlaskConical size={20} className="text-amber-700" /> Demo accounts
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              This is the demo environment. Jump straight in with a seeded account — no password needed here. (The passwords for signing in manually are in
              the project README and <code className="text-xs">.env.example</code>.)
            </p>
            {error === "demo-missing" && <p className="mt-3 text-sm text-rose-700">Demo accounts haven&apos;t been seeded yet. Run npm run db:seed.</p>}
            <div className="mt-5 space-y-3">
              <form action={demoLoginAction}>
                <input type="hidden" name="role" value="customer" />
                {nextPath && <input type="hidden" name="next" value={nextPath} />}
                <button type="submit" className="flex w-full items-center gap-3 rounded-xl bg-white p-4 text-left ring-1 ring-amber-200 transition hover:ring-brand-400" data-testid="demo-customer-login">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-800">
                    <ShoppingBag size={18} />
                  </span>
                  <span className="text-sm">
                    <span className="block font-bold text-slate-900">Continue as demo shopper</span>
                    <span className="text-slate-500">
                      {DEMO_CUSTOMERS[0].name} · {DEMO_CUSTOMERS[0].email} · has orders, a cart &amp; wishlist
                    </span>
                  </span>
                </button>
              </form>
              {demoAdminQuickLoginEnabled() ? (
                <form action={demoLoginAction}>
                  <input type="hidden" name="role" value="admin" />
                  <button type="submit" className="flex w-full items-center gap-3 rounded-xl bg-white p-4 text-left ring-1 ring-amber-200 transition hover:ring-brand-400" data-testid="demo-admin-login">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-white">
                      <ShieldCheck size={18} />
                    </span>
                    <span className="text-sm">
                      <span className="block font-bold text-slate-900">Continue as demo admin</span>
                      <span className="text-slate-500">{DEMO_ADMIN.email} · manage products, orders, coupons &amp; reviews</span>
                    </span>
                  </button>
                </form>
              ) : (
                <p className="flex items-center gap-3 rounded-xl bg-white/70 p-4 text-sm text-slate-600 ring-1 ring-amber-200" data-testid="demo-admin-password-note">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-700">
                    <ShieldCheck size={18} />
                  </span>
                  <span>
                    On this public deployment the store admin ({DEMO_ADMIN.email}) signs in with a password, so visitors can browse and shop but can&apos;t edit the
                    catalogue.
                  </span>
                </p>
              )}
            </div>
            <p className="mt-4 text-xs text-slate-500">Other demo shoppers: {DEMO_CUSTOMERS.slice(1).map((c) => c.email).join(", ")}.</p>
          </section>
        )}
      </div>
    </div>
  );
}
