"use client";

import Link from "next/link";
import { ChevronRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/lib/site";

type Cat = { slug: string; name: string; subcategories: Array<{ slug: string; name: string }> };

export function MobileMenu({ categories, signedIn, isAdmin }: { categories: Cat[]; signedIn: boolean; isAdmin: boolean }) {
  const pathname = usePathname();
  // The menu is open only for the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" className="grid h-10 w-10 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
        <Menu size={22} />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <nav className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col overflow-y-auto bg-white shadow-pop">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <span className="font-bold text-slate-900">Shop by category</span>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close menu">
                <X size={20} />
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {categories.map((c) => (
                <li key={c.slug}>
                  <div className="flex items-center">
                    <Link href={`/category/${c.slug}`} className="flex-1 px-4 py-3 font-semibold text-slate-800">
                      {c.name}
                    </Link>
                    <button
                      type="button"
                      className="px-4 py-3 text-slate-400"
                      onClick={() => setExpanded(expanded === c.slug ? null : c.slug)}
                      aria-label={`Show ${c.name} subcategories`}
                      aria-expanded={expanded === c.slug}
                    >
                      <ChevronRight size={18} className={`transition ${expanded === c.slug ? "rotate-90" : ""}`} />
                    </button>
                  </div>
                  {expanded === c.slug && (
                    <ul className="bg-slate-50 pb-2">
                      {c.subcategories.map((s) => (
                        <li key={s.slug}>
                          <Link href={`/category/${c.slug}?sub=${s.slug}`} className="block px-6 py-2 text-sm text-slate-700">
                            {s.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <ul className="mt-2 border-t border-slate-100 py-2">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block px-4 py-2.5 text-sm font-medium text-slate-700">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={signedIn ? "/account" : "/login"} className="block px-4 py-2.5 text-sm font-medium text-slate-700">
                  {signedIn ? "My account & orders" : "Sign in / Register"}
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link href="/admin" className="block px-4 py-2.5 text-sm font-semibold text-brand-700">
                    Admin dashboard
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
