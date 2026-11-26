import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getWishlist } from "@/lib/data/account";
import { ProductGrid } from "@/components/store/ProductCard";

export const metadata: Metadata = { title: "My wishlist" };

export default async function WishlistPage() {
  const user = await requireUser("/wishlist");
  const items = await getWishlist(user.id);
  return (
    <div className="container-page py-6">
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        My wishlist <span className="text-base font-semibold text-slate-500">({items.length})</span>
      </h1>
      {items.length ? (
        <ProductGrid products={items} wishlistIds={new Set(items.map((i) => i.id))} signedIn columns="wide" />
      ) : (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <Heart size={40} className="text-rose-300" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">Your wishlist is empty</h2>
          <p className="mt-1 text-sm text-slate-500">Tap the heart on any product to save it for later.</p>
          <Link href="/" className="btn-primary mt-5">
            Discover products
          </Link>
        </div>
      )}
    </div>
  );
}
