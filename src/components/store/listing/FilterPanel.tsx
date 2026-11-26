"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { formatINR } from "@/lib/money";

type Facet = { slug: string; name: string; count: number };

export type FilterPanelProps = {
  brands: Facet[];
  subcategories: Facet[];
  categories: Facet[];
  showCategories: boolean;
  price: { min: number; max: number };
  lockSale?: boolean;
};

function useParamUpdater() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const update = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    next.delete("page");
    const qs = next.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { params, update, pending };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-slate-100 py-4 last:border-0">
      <legend className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</legend>
      {children}
    </fieldset>
  );
}

function PriceInputs({
  initialMin,
  initialMax,
  bounds,
  onApply,
}: {
  initialMin: string;
  initialMax: string;
  bounds: { min: number; max: number };
  onApply: (lo: number | null, hi: number | null) => void;
}) {
  const [min, setMin] = useState(initialMin);
  const [max, setMax] = useState(initialMax);
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const lo = Number(min);
        const hi = Number(max);
        onApply(min && Number.isFinite(lo) && lo >= 0 ? Math.floor(lo) : null, max && Number.isFinite(hi) && hi > 0 ? Math.ceil(hi) : null);
      }}
    >
      <label className="flex-1">
        <span className="sr-only">Minimum price</span>
        <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d]/g, ""))} placeholder={`₹${Math.floor(bounds.min / 100)}`} className="input px-2.5 py-2" />
      </label>
      <span className="pb-2 text-slate-400">–</span>
      <label className="flex-1">
        <span className="sr-only">Maximum price</span>
        <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d]/g, ""))} placeholder={`₹${Math.ceil(bounds.max / 100)}`} className="input px-2.5 py-2" />
      </label>
      <button type="submit" className="btn-outline px-3 py-2">
        Go
      </button>
    </form>
  );
}

function Panel(props: FilterPanelProps & { onDone?: () => void }) {
  const { params, update, pending } = useParamUpdater();
  const selectedBrands = params.getAll("brand");

  const toggle = (key: string, value = "1") =>
    update((p) => {
      if (p.get(key) === value) p.delete(key);
      else p.set(key, value);
    });

  const anyFilter = ["brand", "sub", "min", "max", "rating", "stock", "sale", "category"].some((k) => params.has(k) && !(k === "sale" && props.lockSale));

  return (
    <div className={pending ? "opacity-70 transition" : "transition"} aria-busy={pending}>
      <div className="flex items-center justify-between pb-1">
        <h2 className="text-sm font-extrabold text-slate-900">Filters</h2>
        {anyFilter && (
          <button
            type="button"
            className="text-xs font-semibold text-brand-700 hover:underline"
            onClick={() =>
              update((p) => {
                for (const k of ["brand", "sub", "min", "max", "rating", "stock", "category"]) p.delete(k);
                if (!props.lockSale) p.delete("sale");
              })
            }
          >
            Clear all
          </button>
        )}
      </div>

      {props.showCategories && props.categories.length > 0 && (
        <Section title="Category">
          <ul className="space-y-1.5">
            {props.categories.map((c) => (
              <li key={c.slug}>
                <a href={`/category/${c.slug}${params.get("q") ? `?q=${encodeURIComponent(params.get("q")!)}` : ""}`} className="flex justify-between text-sm text-slate-700 hover:text-brand-700">
                  <span>{c.name}</span>
                  <span className="text-xs text-slate-400">{c.count}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {props.subcategories.length > 0 && (
        <Section title="Type">
          <ul className="space-y-1">
            {props.subcategories.map((s) => {
              const active = params.get("sub") === s.slug;
              return (
                <li key={s.slug}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-slate-700 hover:bg-slate-50">
                    <input type="radio" name="sub" checked={active} onChange={() => update((p) => p.set("sub", s.slug))} className="h-4 w-4 accent-brand-700" />
                    <span className="flex-1">{s.name}</span>
                    <span className="text-xs text-slate-400">{s.count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {params.get("sub") && (
            <button type="button" className="mt-1 text-xs font-semibold text-brand-700 hover:underline" onClick={() => update((p) => p.delete("sub"))}>
              Show all types
            </button>
          )}
        </Section>
      )}

      {props.brands.length > 0 && (
        <Section title="Brand">
          <ul className="max-h-60 space-y-1 overflow-y-auto pr-1">
            {props.brands.map((b) => {
              const checked = selectedBrands.includes(b.slug);
              return (
                <li key={b.slug}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-slate-700 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        update((p) => {
                          const current = p.getAll("brand");
                          p.delete("brand");
                          for (const v of checked ? current.filter((x) => x !== b.slug) : [...current, b.slug]) p.append("brand", v);
                        })
                      }
                      className="h-4 w-4 rounded accent-brand-700"
                    />
                    <span className="flex-1">{b.name}</span>
                    <span className="text-xs text-slate-400">{b.count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="Price">
        <PriceInputs
          key={`${params.get("min") ?? ""}-${params.get("max") ?? ""}`}
          initialMin={params.get("min") ?? ""}
          initialMax={params.get("max") ?? ""}
          bounds={props.price}
          onApply={(lo, hi) =>
            update((p) => {
              if (lo != null) p.set("min", String(lo));
              else p.delete("min");
              if (hi != null) p.set("max", String(hi));
              else p.delete("max");
            })
          }
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            ["Under ₹500", null, "500"],
            ["₹500 – ₹2,000", "500", "2000"],
            ["₹2,000 – ₹10,000", "2000", "10000"],
            ["Above ₹10,000", "10000", null],
          ].map(([label, lo, hi]) => (
            <button
              key={label}
              type="button"
              onClick={() =>
                update((p) => {
                  if (lo) p.set("min", lo);
                  else p.delete("min");
                  if (hi) p.set("max", hi);
                  else p.delete("max");
                })
              }
              className={`rounded-full border px-2.5 py-1 text-xs font-medium ${params.get("min") === (lo ?? null) && params.get("max") === (hi ?? null) ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Range in results: {formatINR(props.price.min)} – {formatINR(props.price.max)}
        </p>
      </Section>

      <Section title="Customer rating">
        <div className="space-y-1">
          {[4, 3].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-slate-700 hover:bg-slate-50">
              <input type="radio" name="rating" checked={params.get("rating") === String(r)} onChange={() => toggle("rating", String(r))} className="h-4 w-4 accent-brand-700" />
              {r}★ &amp; above
            </label>
          ))}
          {params.get("rating") && (
            <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => update((p) => p.delete("rating"))}>
              Any rating
            </button>
          )}
        </div>
      </Section>

      <Section title="Availability & offers">
        <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-slate-700">
          <input type="checkbox" checked={params.get("stock") === "1"} onChange={() => toggle("stock")} className="h-4 w-4 rounded accent-brand-700" />
          In stock only
        </label>
        {!props.lockSale && (
          <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-slate-700">
            <input type="checkbox" checked={params.get("sale") === "1"} onChange={() => toggle("sale")} className="h-4 w-4 rounded accent-brand-700" />
            On sale (discounted)
          </label>
        )}
      </Section>
      {props.onDone && (
        <button type="button" onClick={props.onDone} className="btn-primary mt-2 w-full">
          Show results
        </button>
      )}
    </div>
  );
}

export function FilterPanel(props: FilterPanelProps) {
  return <Panel {...props} />;
}

export function MobileFilterButton(props: FilterPanelProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-outline px-3 py-2 lg:hidden">
        <SlidersHorizontal size={16} /> Filters
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[88%] max-w-sm overflow-y-auto bg-white p-4 shadow-pop">
            <div className="mb-2 flex justify-end">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close filters">
                <X size={20} />
              </button>
            </div>
            <Panel {...props} onDone={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

export function SortSelect({ options, value }: { options: Array<{ value: string; label: string }>; value: string }) {
  const { update, pending } = useParamUpdater();
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="hidden sm:inline">Sort by</span>
      <select
        value={value}
        disabled={pending}
        onChange={(e) => update((p) => p.set("sort", e.target.value))}
        className="rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-8 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        aria-label="Sort products"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
