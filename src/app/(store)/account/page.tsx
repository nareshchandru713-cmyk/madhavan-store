import type { Metadata } from "next";
import Link from "next/link";
import { FlaskConical, Heart, LogOut, MapPin, Package, ShoppingCart } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { listAddresses, getWishlistCount } from "@/lib/data/account";
import { listOrdersForUser, PAYMENT_LABEL } from "@/lib/data/orders";
import { formatDate } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { deleteAddressAction, setDefaultAddressAction } from "@/app/actions/account";
import { logoutAction } from "@/app/actions/auth";
import { AddressForm } from "@/components/store/account/AddressForm";
import { StatusBadge } from "@/components/store/orders/OrderDetail";
import { ProductImage } from "@/components/ui/ProductImage";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; notice?: string }> }) {
  const { welcome, notice } = await searchParams;
  const user = await requireUser("/account");
  const [orders, addresses, wishlistCount] = await Promise.all([listOrdersForUser(user.id), listAddresses(user.id), getWishlistCount(user.id)]);

  return (
    <div className="container-page py-6">
      {welcome && (
        <p className="mb-5 rounded-2xl bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          Welcome to Madhavan, {user.name.split(" ")[0]}! Use code <strong>WELCOME10</strong> for 10% off your first order.
        </p>
      )}
      {notice === "admin-only" && (
        <p className="mb-5 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">The admin dashboard is only available to store administrators.</p>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Hi, {user.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {user.email} · {user.phone || "no phone"}
            {user.isDemo && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                <FlaskConical size={11} /> Demo account
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === "admin" && (
            <Link href="/admin" className="btn-primary">
              Admin dashboard
            </Link>
          )}
          <Link href="/wishlist" className="btn-outline">
            <Heart size={16} /> Wishlist ({wishlistCount})
          </Link>
          <Link href="/cart" className="btn-outline">
            <ShoppingCart size={16} /> Cart
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="btn-ghost">
              <LogOut size={16} /> Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card p-5" aria-labelledby="orders-heading">
          <h2 id="orders-heading" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Package size={20} /> My orders <span className="text-sm font-semibold text-slate-400">({orders.length})</span>
          </h2>
          {orders.length === 0 ? (
            <div className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600">
              You haven&apos;t placed any orders yet.{" "}
              <Link href="/deals" className="font-semibold text-brand-700 hover:underline">
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/orders/${o.orderNumber}`} className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/30">
                    <div className="flex -space-x-3">
                      {o.items.slice(0, 3).map((i) => (
                        <span key={i.id} className="h-12 w-12 overflow-hidden rounded-lg border-2 border-white bg-slate-100 shadow-sm">
                          <ProductImage src={i.imageUrl} alt="" />
                        </span>
                      ))}
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                        <span className="font-mono">{o.orderNumber}</span>
                        <StatusBadge status={o.status} />
                        {o.isDemo && <span className="badge bg-amber-100 text-amber-800">Demo</span>}
                        {o.isTestMode && !o.isDemo && <span className="badge bg-slate-100 text-slate-600">Test mode</span>}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-slate-500">{o.items.map((i) => i.productName).join(", ")}</p>
                      <p className="text-xs text-slate-400">
                        {formatDate(o.placedAt)} · {PAYMENT_LABEL[o.paymentStatus]}
                      </p>
                    </div>
                    <span className="font-extrabold tabular-nums text-slate-900">{formatINR(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5" aria-labelledby="addresses-heading">
          <h2 id="addresses-heading" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <MapPin size={20} /> Saved addresses
          </h2>
          <ul className="mt-4 space-y-3">
            {addresses.map((a) => (
              <li key={a.id} className="rounded-xl border border-slate-200 p-4 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                  {a.fullName}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">{a.label}</span>
                  {a.isDefault && <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-800">Default</span>}
                </p>
                <p className="mt-1 text-slate-600">
                  {[a.line1, a.line2, a.landmark].filter(Boolean).join(", ")}, {a.city}, {a.state} – {a.pincode}
                </p>
                <p className="text-slate-500">Phone: {a.phone}</p>
                <div className="mt-2 flex gap-3">
                  {!a.isDefault && (
                    <form action={setDefaultAddressAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" className="text-xs font-semibold text-brand-700 hover:underline">
                        Make default
                      </button>
                    </form>
                  )}
                  <form action={deleteAddressAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="text-xs font-semibold text-rose-600 hover:underline">
                      Delete
                    </button>
                  </form>
                </div>
              </li>
            ))}
            {addresses.length === 0 && <li className="text-sm text-slate-500">No saved addresses yet.</li>}
          </ul>
          <div className="mt-4">
            <AddressForm defaultName={user.name} defaultPhone={user.phone} />
          </div>
        </section>
      </div>
    </div>
  );
}
