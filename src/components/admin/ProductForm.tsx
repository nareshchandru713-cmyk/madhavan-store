"use client";

import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useFormAction } from "@/components/ui/useFormAction";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/uploads";
import { saveProductAction } from "@/app/admin/actions";
import { ProductImage } from "@/components/ui/ProductImage";
import { discountPercent } from "@/lib/pricing";
import { parseRupeesToPaise } from "@/lib/money";

type Cat = { id: number; name: string; slug: string; subcategories: Array<{ id: number; name: string }> };

export type ProductFormValues = {
  id?: number;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  categoryId: number | "";
  subcategoryId: number | "";
  shortDescription: string;
  description: string;
  highlights: string;
  specifications: string;
  tags: string;
  mrp: string;
  price: string;
  stock: number;
  lowStockThreshold: number;
  variantLabel: string;
  variants: Array<{ id?: number; name: string; sku: string; mrp: string; price: string; stock: number }>;
  images: Array<{ url: string; alt: string }>;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
};

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="field-error">{msg}</p> : null;
}

export function ProductForm({ initial, categories, brands }: { initial: ProductFormValues; categories: Cat[]; brands: string[] }) {
  const [state, formProps, pending] = useFormAction(saveProductAction, null);
  const e = state?.errors ?? {};
  const [categoryId, setCategoryId] = useState<number | "">(initial.categoryId);
  const [subcategoryId, setSubcategoryId] = useState<number | "">(initial.subcategoryId);
  const [sku, setSku] = useState(initial.sku);
  const [mrp, setMrp] = useState(initial.mrp);
  const [price, setPrice] = useState(initial.price);
  const [variants, setVariants] = useState(initial.variants);
  const [images, setImages] = useState(initial.images);
  const [newUrl, setNewUrl] = useState("");
  const [uploadNames, setUploadNames] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const subcategories = useMemo(() => categories.find((c) => c.id === categoryId)?.subcategories ?? [], [categories, categoryId]);
  const mrpPaise = parseRupeesToPaise(mrp);
  const pricePaise = parseRupeesToPaise(price);
  const off = mrpPaise && pricePaise ? discountPercent(mrpPaise, pricePaise) : 0;
  const priceInvalid = mrpPaise != null && pricePaise != null && pricePaise > mrpPaise;
  const hasVariants = variants.length > 0;
  const variantStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

  const updateVariant = (i: number, patch: Partial<ProductFormValues["variants"][number]>) => setVariants((list) => list.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));
  const moveImage = (i: number, dir: -1 | 1) =>
    setImages((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <form {...formProps} className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <div className="space-y-6">
        <section className="card space-y-4 p-5">
          <h2 className="font-extrabold text-slate-900">Basic details</h2>
          <div>
            <label htmlFor="p-name" className="label">
              Product name
            </label>
            <input id="p-name" name="name" defaultValue={initial.name} className="input" required />
            <Err msg={e.name} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-sku" className="label">
                SKU
              </label>
              <input id="p-sku" name="sku" value={sku} onChange={(ev) => setSku(ev.target.value.toUpperCase())} className="input font-mono" placeholder="EL-SPH-010" required />
              <Err msg={e.sku} />
            </div>
            <div>
              <label htmlFor="p-brand" className="label">
                Brand
              </label>
              <input id="p-brand" name="brand" defaultValue={initial.brand} list="brand-list" className="input" required />
              <datalist id="brand-list">
                {brands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
              <Err msg={e.brand} />
            </div>
            <div>
              <label htmlFor="p-category" className="label">
                Category
              </label>
              <select
                id="p-category"
                name="categoryId"
                value={categoryId}
                onChange={(ev) => {
                  setCategoryId(ev.target.value ? Number(ev.target.value) : "");
                  setSubcategoryId("");
                }}
                className="input"
                required
              >
                <option value="">Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Err msg={e.categoryId} />
            </div>
            <div>
              <label htmlFor="p-sub" className="label">
                Subcategory
              </label>
              <select id="p-sub" name="subcategoryId" value={subcategoryId} onChange={(ev) => setSubcategoryId(ev.target.value ? Number(ev.target.value) : "")} className="input" required>
                <option value="">Choose…</option>
                {subcategories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Err msg={e.subcategoryId} />
            </div>
          </div>
          <div>
            <label htmlFor="p-short" className="label">
              Summary (shown under the title)
            </label>
            <input id="p-short" name="shortDescription" defaultValue={initial.shortDescription} className="input" maxLength={300} required />
            <Err msg={e.shortDescription} />
          </div>
          <div>
            <label htmlFor="p-desc" className="label">
              Description
            </label>
            <textarea id="p-desc" name="description" defaultValue={initial.description} rows={5} className="input" required />
            <Err msg={e.description} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-highlights" className="label">
                Highlights <span className="font-normal text-slate-400">(one per line)</span>
              </label>
              <textarea id="p-highlights" name="highlights" defaultValue={initial.highlights} rows={5} className="input" />
              <Err msg={e.highlights} />
            </div>
            <div>
              <label htmlFor="p-specs" className="label">
                Specifications <span className="font-normal text-slate-400">(“Label: Value” per line)</span>
              </label>
              <textarea id="p-specs" name="specifications" defaultValue={initial.specifications} rows={5} className="input font-mono text-xs" />
              <Err msg={e.specifications} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-tags" className="label">
                Search tags <span className="font-normal text-slate-400">(comma separated)</span>
              </label>
              <input id="p-tags" name="tags" defaultValue={initial.tags} className="input" placeholder="mobile, 5g phone" />
            </div>
            <div>
              <label htmlFor="p-slug" className="label">
                URL slug <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input id="p-slug" name="slug" defaultValue={initial.slug} className="input font-mono text-xs" placeholder="auto-generated from the name" />
              <Err msg={e.slug} />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-extrabold text-slate-900">Options (variants)</h2>
            <button
              type="button"
              onClick={() => setVariants((list) => [...list, { name: "", sku: `${sku || "SKU"}-${list.length + 1}`, mrp: "", price: "", stock: 0 }])}
              className="btn-outline py-1.5 text-xs"
            >
              <Plus size={14} /> Add option
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Use options for sizes, pack sizes, storage and so on. Leave an option&apos;s MRP and price empty to use the main product price. Stock is tracked per option.
          </p>
          {hasVariants && (
            <>
              <div className="max-w-xs">
                <label htmlFor="p-vlabel" className="label">
                  Option name
                </label>
                <input id="p-vlabel" name="variantLabel" defaultValue={initial.variantLabel || "Size"} className="input" placeholder="Size, Pack size, Storage…" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                      <th className="pb-2 pr-2">Name</th>
                      <th className="pb-2 pr-2">SKU</th>
                      <th className="pb-2 pr-2">MRP ₹</th>
                      <th className="pb-2 pr-2">Price ₹</th>
                      <th className="pb-2 pr-2">Stock</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {variants.map((v, i) => (
                      <tr key={i}>
                        <td className="py-1 pr-2">
                          <input value={v.name} onChange={(ev) => updateVariant(i, { name: ev.target.value })} className="input py-2" placeholder="M / 1 kg" aria-label={`Option ${i + 1} name`} />
                        </td>
                        <td className="py-1 pr-2">
                          <input value={v.sku} onChange={(ev) => updateVariant(i, { sku: ev.target.value.toUpperCase() })} className="input py-2 font-mono text-xs" aria-label={`Option ${i + 1} SKU`} />
                        </td>
                        <td className="py-1 pr-2">
                          <input value={v.mrp} onChange={(ev) => updateVariant(i, { mrp: ev.target.value })} inputMode="decimal" className="input py-2" placeholder="same" aria-label={`Option ${i + 1} MRP`} />
                        </td>
                        <td className="py-1 pr-2">
                          <input value={v.price} onChange={(ev) => updateVariant(i, { price: ev.target.value })} inputMode="decimal" className="input py-2" placeholder="same" aria-label={`Option ${i + 1} price`} />
                        </td>
                        <td className="py-1 pr-2">
                          <input
                            type="number"
                            min={0}
                            value={v.stock}
                            onChange={(ev) => updateVariant(i, { stock: Math.max(0, Math.trunc(Number(ev.target.value) || 0)) })}
                            className="input w-24 py-2"
                            aria-label={`Option ${i + 1} stock`}
                          />
                        </td>
                        <td className="py-1">
                          <button type="button" onClick={() => setVariants((list) => list.filter((_, idx) => idx !== i))} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove option ${i + 1}`}>
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {!hasVariants && <input type="hidden" name="variantLabel" value="" />}
          <Err msg={e.variants} />
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-extrabold text-slate-900">Images</h2>
          <p className="text-xs text-slate-500">The first image is the main photo. Upload PNG, JPEG, WebP, GIF or AVIF (up to {MAX_UPLOAD_LABEL} per save), or reference an existing image path.</p>
          {images.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {images.map((img, i) => (
                <li key={img.url + i} className="flex gap-3 rounded-xl border border-slate-200 p-2">
                  <span className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-50">
                    <ProductImage src={img.url} alt="" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate font-mono text-[11px] text-slate-500" title={img.url}>
                      {i === 0 && <span className="mr-1 rounded bg-brand-100 px-1 font-sans font-bold text-brand-800">Main</span>}
                      {img.url}
                    </p>
                    <input
                      value={img.alt}
                      onChange={(ev) => setImages((list) => list.map((x, idx) => (idx === i ? { ...x, alt: ev.target.value } : x)))}
                      placeholder="Alt text"
                      className="input py-1.5 text-xs"
                      aria-label={`Image ${i + 1} alt text`}
                    />
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move image up">
                        <ArrowUp size={14} />
                      </button>
                      <button type="button" onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move image down">
                        <ArrowDown size={14} />
                      </button>
                      <button type="button" onClick={() => setImages((list) => list.filter((_, idx) => idx !== i))} className="ml-auto rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove image">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={newUrl} onChange={(ev) => setNewUrl(ev.target.value)} placeholder="/images/products/… or https://…" className="input" aria-label="Image URL" />
            <button
              type="button"
              className="btn-outline shrink-0"
              onClick={() => {
                const url = newUrl.trim();
                if (url) {
                  setImages((list) => [...list, { url, alt: "" }]);
                  setNewUrl("");
                }
              }}
            >
              Add URL
            </button>
          </div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600 hover:border-brand-400">
            <ImagePlus size={20} className="text-brand-700" />
            <span className="flex-1">{uploadNames.length ? `Will upload: ${uploadNames.join(", ")}` : "Upload images from your computer"}</span>
            <input
              type="file"
              name="uploads"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="sr-only"
              onChange={(ev) => {
                const files = Array.from(ev.target.files ?? []);
                const total = files.reduce((sum, f) => sum + f.size, 0);
                if (total > MAX_UPLOAD_BYTES) {
                  setUploadError(`Those files add up to ${(total / 1048576).toFixed(1)} MB. Upload at most ${MAX_UPLOAD_LABEL} per save.`);
                  ev.target.value = "";
                  setUploadNames([]);
                  return;
                }
                setUploadError(null);
                setUploadNames(files.map((f) => f.name));
              }}
            />
          </label>
          <Err msg={uploadError ?? e.images} />
          {images.length === 0 && uploadNames.length === 0 && <p className="text-xs text-amber-700">No image yet — the store will show a category placeholder until you add one.</p>}
        </section>
      </div>

      <div className="space-y-6">
        <section className="card space-y-4 p-5">
          <h2 className="font-extrabold text-slate-900">Pricing</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-mrp" className="label">
                MRP (₹)
              </label>
              <input id="p-mrp" name="mrp" value={mrp} onChange={(ev) => setMrp(ev.target.value)} inputMode="decimal" className="input" required />
              <Err msg={e.originalPrice} />
            </div>
            <div>
              <label htmlFor="p-price" className="label">
                Selling price (₹)
              </label>
              <input id="p-price" name="price" value={price} onChange={(ev) => setPrice(ev.target.value)} inputMode="decimal" className="input" aria-invalid={priceInvalid} required />
              <Err msg={e.sellingPrice ?? (priceInvalid ? "Selling price can't be higher than the MRP" : undefined)} />
            </div>
          </div>
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {priceInvalid ? "—" : off > 0 ? <>Shoppers see <strong className="text-emerald-700">{off}% off</strong> (rounded down).</> : "Regular price — no discount shown."}
          </p>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-extrabold text-slate-900">Inventory</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-stock" className="label">
                Stock
              </label>
              {hasVariants ? (
                <>
                  <input id="p-stock" value={variantStock} disabled className="input" readOnly />
                  <input type="hidden" name="stock" value={0} />
                  <p className="mt-1 text-xs text-slate-500">Sum of option stock</p>
                </>
              ) : (
                <input id="p-stock" name="stock" type="number" min={0} defaultValue={initial.stock} className="input" />
              )}
              <Err msg={e.stock} />
            </div>
            <div>
              <label htmlFor="p-low" className="label">
                Low-stock alert at
              </label>
              <input id="p-low" name="lowStockThreshold" type="number" min={0} defaultValue={initial.lowStockThreshold} className="input" />
            </div>
          </div>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="font-extrabold text-slate-900">Visibility</h2>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="h-4 w-4 rounded accent-brand-700" /> Published (visible in the store)
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="isFeatured" defaultChecked={initial.isFeatured} className="h-4 w-4 rounded accent-brand-700" /> Featured on the homepage
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="isNewArrival" defaultChecked={initial.isNewArrival} className="h-4 w-4 rounded accent-brand-700" /> Show in New arrivals
          </label>
        </section>

        {state?.message && !state.ok && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200">
            {state.message}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full py-3 text-base" data-testid="save-product">
          {pending && <Loader2 size={18} className="animate-spin" />}
          {initial.id ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}
