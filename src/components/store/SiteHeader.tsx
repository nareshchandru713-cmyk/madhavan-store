import Link from "next/link";
import { Suspense } from "react";
import { Heart, LayoutDashboard, ShoppingCart, User } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getCartCount } from "@/lib/data/cart";
import { getCategories } from "@/lib/data/catalog";
import { getWishlistCount } from "@/lib/data/account";
import { NAV_LINKS } from "@/lib/site";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { SearchBox } from "./SearchBox";

function CountBadge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-marigold-400 px-1 text-[11px] font-extrabold text-slate-900 ring-2 ring-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

export async function SiteHeader() {
  const [user, cartCount, categories] = await Promise.all([getCurrentUser(), getCartCount(), getCategories()]);
  const wishlistCount = await getWishlistCount(user?.id);
  const firstName = user?.name.split(" ")[0];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container-page flex items-center gap-2 py-3 sm:gap-4">
        <MobileMenu categories={categories} signedIn={Boolean(user)} isAdmin={user?.role === "admin"} />
        <Logo />
        <Suspense fallback={<div className="hidden h-11 flex-1 md:block" />}>
          <SearchBox className="hidden flex-1 md:block" />
        </Suspense>
        <nav className="ml-auto flex items-center gap-1 sm:gap-2" aria-label="Account">
          {user?.role === "admin" && (
            <Link href="/admin" className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 lg:flex">
              <LayoutDashboard size={18} /> Admin
            </Link>
          )}
          <Link href={user ? "/account" : "/login"} className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
            <User size={20} />
            <span className="hidden sm:inline">{user ? `Hi, ${firstName}` : "Sign in"}</span>
          </Link>
          <Link href="/wishlist" className="relative rounded-xl p-2.5 text-slate-700 hover:bg-slate-100" aria-label={`Wishlist (${wishlistCount})`}>
            <Heart size={20} />
            <CountBadge n={wishlistCount} />
          </Link>
          <Link href="/cart" className="relative flex items-center gap-2 rounded-xl bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800" aria-label={`Cart (${cartCount} items)`}>
            <ShoppingCart size={19} />
            <span className="hidden sm:inline">Cart</span>
            <CountBadge n={cartCount} />
          </Link>
        </nav>
      </div>
      <div className="container-page pb-3 md:hidden">
        <Suspense fallback={<div className="h-11" />}>
          <SearchBox />
        </Suspense>
      </div>
      <div className="hidden border-t border-slate-100 lg:block">
        <nav className="container-page flex items-center gap-1 py-1.5 text-sm" aria-label="Categories">
          {categories.map((c) => (
            <div key={c.slug} className="group relative">
              <Link href={`/category/${c.slug}`} className="block rounded-lg px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 hover:text-brand-800">
                {c.name}
              </Link>
              <div className="invisible absolute left-0 top-full z-50 w-64 translate-y-1 rounded-xl border border-slate-200 bg-white p-2 opacity-0 shadow-pop transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                {c.subcategories.map((s) => (
                  <Link key={s.slug} href={`/category/${c.slug}?sub=${s.slug}`} className="flex justify-between rounded-lg px-3 py-1.5 text-slate-700 hover:bg-brand-50 hover:text-brand-800">
                    <span>{s.name}</span>
                    <span className="text-xs text-slate-400">{s.productCount}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <span className="mx-2 h-5 w-px bg-slate-200" />
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={`rounded-lg px-3 py-1.5 font-medium hover:bg-slate-100 ${l.href === "/deals" ? "text-rose-600" : "text-slate-600"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
