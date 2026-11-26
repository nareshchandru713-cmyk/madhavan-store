import Link from "next/link";
import { RotateCcw, ShieldCheck, Truck, BadgePercent } from "lucide-react";
import { getCategories } from "@/lib/data/catalog";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";

const PERKS = [
  { icon: Truck, title: "Free delivery", text: "On orders above ₹499" },
  { icon: RotateCcw, title: "Easy returns", text: "7-day returns, 15-day exchanges" },
  { icon: ShieldCheck, title: "Secure checkout", text: "Test-mode payments in this demo" },
  { icon: BadgePercent, title: "Great offers", text: "Coupons on every category" },
];

export function PerksStrip() {
  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="container-page grid grid-cols-2 gap-4 py-6 md:grid-cols-4">
        {PERKS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <Icon size={22} />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">{title}</p>
              <p className="text-xs text-slate-500">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export async function SiteFooter() {
  const categories = await getCategories();
  return (
    <footer className="mt-auto bg-brand-950 text-brand-100">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo tone="light" />
          <p className="mt-4 max-w-sm text-sm leading-6 text-brand-200/80">{SITE.tagline}.</p>
          <p className="mt-4 text-sm text-brand-200/80">
            Customer care: {SITE.supportPhone} · {SITE.supportEmail}
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Shop</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="hover:text-white">
                  {c.name} <span className="text-brand-300/60">({c.productCount})</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/deals" className="hover:text-white">Today&apos;s deals</Link>
            </li>
            <li>
              <Link href="/new-arrivals" className="hover:text-white">New arrivals</Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Your account</h3>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/account" className="hover:text-white">Orders &amp; addresses</Link></li>
            <li><Link href="/wishlist" className="hover:text-white">Wishlist</Link></li>
            <li><Link href="/cart" className="hover:text-white">Cart</Link></li>
            <li><Link href="/offers" className="hover:text-white">Coupons &amp; offers</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Policies</h3>
          <ul className="mt-4 space-y-2 text-sm text-brand-200/90">
            <li>Prices include GST</li>
            <li>₹49 delivery below ₹499</li>
            <li>Cash on delivery available</li>
            <li>Ships across India</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-brand-200/70 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {SITE.legalName}. All prices in Indian Rupees (₹).</p>
          <p>
            Demonstration storefront: brands, products, reviews and sample orders are fictional demo data; product artwork is original.
          </p>
        </div>
      </div>
    </footer>
  );
}
