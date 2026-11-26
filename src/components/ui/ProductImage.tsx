"use client";

import { useState } from "react";
import { placeholderImagePath } from "@/lib/images";

type Props = {
  src: string | null | undefined;
  alt: string;
  categorySlug?: string | null;
  className?: string;
  /** "contain" keeps the whole product visible; "cover" fills the frame. */
  fit?: "contain" | "cover";
  priority?: boolean;
};

/**
 * Product image with a consistent square frame, object-fit handling and a
 * category placeholder if the image is missing or fails to load.
 */
export function ProductImage({ src, alt, categorySlug, className = "", fit = "contain", priority = false }: Props) {
  const fallback = placeholderImagePath(categorySlug);
  const [current, setCurrent] = useState(src || fallback);
  const [failed, setFailed] = useState(!src);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      width={800}
      height={800}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        if (!failed) {
          setFailed(true);
          setCurrent(fallback);
        }
      }}
      className={`h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"} ${className}`}
      data-fallback={failed ? "true" : undefined}
    />
  );
}
