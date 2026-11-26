"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, ClipboardList, Image as ImageIcon, LayoutDashboard, MessageSquare, Ticket, Users, Warehouse } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Boxes },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/inventory", label: "Inventory", icon: Warehouse },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
];

export function AdminNav({ orientation = "vertical" }: { orientation?: "vertical" | "horizontal" }) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(href + "/"));
  if (orientation === "horizontal") {
    return (
      <nav className="scrollbar-none flex gap-1 overflow-x-auto" aria-label="Admin">
        {LINKS.map(({ href, label, exact }) => (
          <Link key={href} href={href} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold ${isActive(href, exact) ? "bg-brand-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            {label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav className="space-y-1" aria-label="Admin">
      {LINKS.map(({ href, label, icon: Icon, exact }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href, exact) ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive(href, exact) ? "bg-white/10 text-white" : "text-brand-200/80 hover:bg-white/5 hover:text-white"}`}
        >
          <Icon size={18} /> {label}
        </Link>
      ))}
    </nav>
  );
}
