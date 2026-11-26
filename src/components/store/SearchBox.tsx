"use client";

import Form from "next/form";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatINR } from "@/lib/money";
import { ProductImage } from "@/components/ui/ProductImage";

type Suggestion = { slug: string; name: string; image: string | null; price: number; category: string };

export function SearchBox({ className = "" }: { className?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((d: { items: Suggestion[] }) => {
          setItems(d.items);
          setActive(-1);
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const visible = q.trim().length >= 2 ? items : [];
  const showList = open && visible.length > 0;

  return (
    <div ref={wrap} className={`relative ${className}`}>
      <Form action="/search" onSubmit={() => setOpen(false)} role="search">
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search products
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            id={`${listId}-input`}
            name="q"
            value={q}
            autoComplete="off"
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (!showList) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(visible.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(-1, a - 1));
              } else if (e.key === "Enter" && active >= 0) {
                e.preventDefault();
                setOpen(false);
                router.push(`/product/${visible[active].slug}`);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder="Search for phones, atta, hoodies, detergent…"
            className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-20 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} className="absolute right-14 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600" aria-label="Clear search">
              <X size={16} />
            </button>
          )}
          <button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800">
            Search
          </button>
        </div>
      </Form>
      {showList && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop">
          {visible.map((s, i) => (
            <li key={s.slug} role="option" aria-selected={i === active}>
              <Link
                href={`/product/${s.slug}`}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 text-sm ${i === active ? "bg-brand-50" : "hover:bg-slate-50"}`}
              >
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  <ProductImage src={s.image} alt="" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-800">{s.name}</span>
                  <span className="text-xs text-slate-500">{s.category}</span>
                </span>
                <span className="font-semibold text-slate-900">{formatINR(s.price)}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={`/search?q=${encodeURIComponent(q.trim())}`}
              onClick={() => setOpen(false)}
              className="block border-t border-slate-100 px-3 py-2.5 text-sm font-semibold text-brand-700 hover:bg-slate-50"
            >
              See all results for “{q.trim()}”
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
