import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgePercent } from "lucide-react";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { RegisterForm } from "@/components/store/auth/AuthForms";
import { BrowseOnlyCard } from "@/components/store/BrowseOnlyCard";
import { isBrowseOnly } from "@/lib/browse-only";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (isBrowseOnly()) return <BrowseOnlyCard title="New accounts are turned off on this preview" />;
  if (await getCurrentUser()) redirect(safeNext(next, "/account"));
  return (
    <div className="container-page py-10">
      <section className="card mx-auto max-w-lg p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">It takes less than a minute.</p>
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-marigold-50 px-3 py-2.5 text-sm text-marigold-700 ring-1 ring-marigold-200">
          <BadgePercent size={18} /> New customers get 10% off their first order with code <strong>WELCOME10</strong>.
        </p>
        <div className="mt-6">
          <RegisterForm next={next ? safeNext(next) : undefined} />
        </div>
      </section>
    </div>
  );
}
