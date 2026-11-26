import Link from "next/link";
import { LogoMark } from "@/components/store/Logo";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <LogoMark size={52} />
      <h1 className="mt-6 text-3xl font-extrabold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">The page or product you&apos;re looking for doesn&apos;t exist or is no longer available.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">
          Go to homepage
        </Link>
        <Link href="/search" className="btn-outline">
          Browse all products
        </Link>
      </div>
    </div>
  );
}
