import Link from "next/link";
import { Eye } from "lucide-react";

/** Shown instead of sign-in and account forms on a browse-only preview. */
export function BrowseOnlyCard({ title }: { title: string }) {
  return (
    <div className="container-page py-10">
      <section className="card mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center" data-testid="browse-only-card">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-100 text-brand-800">
          <Eye size={22} />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">
          This live preview is for browsing the catalogue. Sign-in, carts, checkout and the store admin are turned off here, because the preview
          doesn&apos;t keep data between visits.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">
            Browse the store
          </Link>
          <Link href="/deals" className="btn-outline">
            See today&apos;s deals
          </Link>
        </div>
      </section>
    </div>
  );
}
