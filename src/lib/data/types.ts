export type Availability = "in_stock" | "low_stock" | "out_of_stock";

export type ProductCardData = {
  id: number;
  sku: string;
  slug: string;
  name: string;
  shortDescription: string;
  brandName: string;
  brandSlug: string;
  categorySlug: string;
  categoryName: string;
  subcategorySlug: string;
  subcategoryName: string;
  /** Paise. */
  originalPrice: number;
  /** Paise. */
  sellingPrice: number;
  discountPercent: number;
  stock: number;
  lowStockThreshold: number;
  availability: Availability;
  ratingAvg: number;
  ratingCount: number;
  demoReviewCount: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isActive: boolean;
  hasVariants: boolean;
  variantLabel: string;
  image: string | null;
  imageAlt: string;
  createdAt: string;
};

export type ProductVariant = {
  id: number;
  sku: string;
  name: string;
  /** Effective prices in paise (variant override or product price). */
  originalPrice: number;
  sellingPrice: number;
  discountPercent: number;
  hasOwnPrice: boolean;
  stock: number;
};

export type ProductDetail = ProductCardData & {
  description: string;
  highlights: string[];
  specifications: Array<{ label: string; value: string }>;
  tags: string[];
  images: Array<{ url: string; alt: string }>;
  variants: ProductVariant[];
  source: "seed" | "admin";
  updatedAt: string;
  brandId: number;
  categoryId: number;
  subcategoryId: number;
};

export type Banner = {
  id: number;
  slug: string;
  placement: "hero" | "category" | "seasonal" | "campaign" | "new_arrivals";
  categorySlug: string | null;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  theme: "dark" | "light";
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  sortOrder: number;
};

export type Category = {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  accent: string;
  productCount: number;
  subcategories: Array<{ id: number; slug: string; name: string; productCount: number }>;
};
