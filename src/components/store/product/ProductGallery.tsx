"use client";

import { useState } from "react";
import { ProductImage } from "@/components/ui/ProductImage";

export function ProductGallery({ images, name, categorySlug, badge }: { images: Array<{ url: string; alt: string }>; name: string; categorySlug: string; badge?: React.ReactNode }) {
  const list = images.length ? images : [{ url: "", alt: name }];
  const [active, setActive] = useState(0);
  const current = list[Math.min(active, list.length - 1)];

  return (
    <div className="flex flex-col-reverse gap-3 self-start sm:flex-row sm:items-start lg:sticky lg:top-36">
      {list.length > 1 && (
        <div className="flex gap-2 sm:flex-col" role="tablist" aria-label="Product images">
          {list.map((img, i) => (
            <button
              key={img.url + i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Show image ${i + 1}`}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              className={`h-16 w-16 overflow-hidden rounded-xl border-2 bg-slate-50 sm:h-20 sm:w-20 ${i === active ? "border-brand-600" : "border-transparent ring-1 ring-slate-200 hover:ring-slate-300"}`}
            >
              <ProductImage src={img.url} alt="" categorySlug={categorySlug} />
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-square w-full flex-1 overflow-hidden rounded-3xl border border-slate-200 bg-white">
        <ProductImage key={current.url} src={current.url} alt={current.alt || name} categorySlug={categorySlug} priority />
        {badge && <div className="absolute left-4 top-4">{badge}</div>}
      </div>
    </div>
  );
}
