/** Pure image-path helpers (safe to import from client components). */

export const DEFAULT_PRODUCT_IMAGES = (sku: string): [string, string] => {
  const base = `/images/products/${sku.toLowerCase()}`;
  return [`${base}-1.svg`, `${base}-2.svg`];
};

export const categoryImagePath = (slug: string) => `/images/categories/${slug}.svg`;

export const bannerImagePath = (slug: string) => `/images/banners/${slug}.svg`;

export const placeholderImagePath = (categorySlug?: string | null) =>
  categorySlug && ["electronics", "clothing", "groceries", "household"].includes(categorySlug)
    ? `/images/placeholders/${categorySlug}.svg`
    : "/images/placeholders/product.svg";
