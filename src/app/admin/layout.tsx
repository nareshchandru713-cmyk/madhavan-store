import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, FlaskConical, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { isDemoEnv } from "@/lib/env";
import { logoutAction } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/store/Logo";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | Madhavan" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="flex min-h-screen flex-1 bg-slate-100">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-brand-950 p-4 lg:flex">
        <div className="px-2 pb-6 pt-2">
          <Logo href="/admin" tone="light" />
          <p className="mt-1 pl-11 text-[11px] font-semibold uppercase tracking-widest text-brand-300/70">Store admin</p>
        </div>
        <AdminNav />
        <div className="mt-auto space-y-2 border-t border-white/10 pt-4 text-xs text-brand-200/70">
          <p className="truncate px-2">{admin.email}</p>
          <Link href="/" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5 hover:text-white">
            <ExternalLink size={14} /> View storefront
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5 hover:text-white">
              <LogOut size={14} /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Logo href="/admin" />
            <Link href="/" className="text-sm font-semibold text-brand-700">
              Storefront →
            </Link>
          </div>
          <div className="px-3 pb-2">
            <AdminNav orientation="horizontal" />
          </div>
        </header>
        {isDemoEnv() && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6">
            <FlaskConical size={14} />
            Demo environment — changes only affect the local demo database. Seeded demo records are labelled “Demo”; checkout runs in test mode.
          </div>
        )}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
